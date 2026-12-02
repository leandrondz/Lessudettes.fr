// Passage d'une réservation en "Payée", "Annulée" ou "Remboursée" (paiement en ligne et annulations).
// Ces fonctions peuvent être appelées plusieurs fois pour la même réservation (webhook + retour sur le site) :
// seul le premier appel change le statut et envoie l'email.
import { prisma } from "./prisma.js";
import { sendMail } from "./mailer.js";
import { eventCancelled, reservationConfirmed, reservationRefunded, waitlistEventCancelled } from "./emails.js";
import type { RefundMode } from "./emails.js";
import { expireCheckoutSession, getCheckoutSession, refundCheckoutSession, stripeEnabled } from "./stripe.js";
import { releasePending } from "./reservationGuard.js";

export async function markReservationPaid(id_reservation: number) {
  const { count } = await prisma.reservation.updateMany({
    where: { id_reservation, status: "PENDING" },
    data: { status: "PAID" },
  });
  releasePending(id_reservation);
  const r = await prisma.reservation.findUniqueOrThrow({ where: { id_reservation }, include: { event: true } });

  if (count === 0) {
    // Paiement arrivé alors que la réservation venait d'être annulée (ex. : événement annulé pendant le paiement)
    // => on rembourse automatiquement pour ne pas garder l'argent
    if (r.status === "CANCELLED" && r.stripe_session_id && stripeEnabled()) {
      await refundCheckoutSession(r.stripe_session_id);
      await prisma.reservation.update({ where: { id_reservation }, data: { status: "REFUNDED" } });
      console.warn(`Réservation #${id_reservation} payée après annulation : remboursée automatiquement`);
    }
    return false;
  }
  await sendMail(reservationConfirmed(r, r.event));
  console.log(`Réservation #${id_reservation} payée (${r.event.title})`);
  return true;
}

// Page de paiement expirée sans paiement : on libère les places
export async function markReservationExpired(id_reservation: number) {
  const { count } = await prisma.reservation.updateMany({
    where: { id_reservation, status: "PENDING" },
    data: { status: "CANCELLED" },
  });
  releasePending(id_reservation);
  return count > 0;
}

// Annule une réservation encore en attente et ferme sa page Stripe (places libérées tout de suite)
export async function abandonReservation(id_reservation: number) {
  const r = await prisma.reservation.findUnique({ where: { id_reservation } });
  if (!r || r.status !== "PENDING") return false;
  if (r.stripe_session_id && stripeEnabled()) {
    await expireCheckoutSession(r.stripe_session_id).catch((err) =>
      console.error(`Expiration Stripe impossible (réservation #${id_reservation}) :`, (err as Error).message),
    );
  }
  return markReservationExpired(id_reservation);
}

// Rembourse une réservation payée (admin). Avec Stripe : remboursement automatique sur la carte.
// Sans Stripe : l'équipe a remboursé elle-même (virement, espèces…), on enregistre et on prévient.
export async function refundReservation(id_reservation: number) {
  // Passage PAID -> REFUNDED d'abord, de façon atomique : un double clic ne rembourse pas deux fois
  const { count } = await prisma.reservation.updateMany({
    where: { id_reservation, status: "PAID" },
    data: { status: "REFUNDED" },
  });
  if (count === 0) throw new Error("Seule une réservation payée peut être remboursée (déjà remboursée ?)");
  const r = await prisma.reservation.findUniqueOrThrow({ where: { id_reservation }, include: { event: true } });

  let viaStripe = false;
  try {
    // Payée en ligne ? (une réservation passée en "Payée" à la main peut avoir une page Stripe jamais payée)
    if (r.stripe_session_id && stripeEnabled()) {
      viaStripe = (await getCheckoutSession(r.stripe_session_id)).payment_status === "paid";
    }
  } catch (err) {
    await prisma.reservation.update({ where: { id_reservation }, data: { status: "PAID" } });
    throw err;
  }
  if (viaStripe) {
    try {
      await refundCheckoutSession(r.stripe_session_id!);
    } catch (err) {
      // Stripe a refusé : la réservation redevient "Payée"
      await prisma.reservation.update({ where: { id_reservation }, data: { status: "PAID" } });
      throw err;
    }
  }
  const updated = r;
  const email_sent = r.price > 0 ? await sendMail(reservationRefunded(r, r.event, viaStripe)) : false;
  return { ...updated, email_sent };
}

async function isPaidOnline(sessionId: string) {
  try {
    return (await getCheckoutSession(sessionId)).payment_status === "paid";
  } catch {
    return true; // Stripe injoignable : on tente le remboursement, l'échec sera listé "à rembourser"
  }
}

export type CancelSummary = {
  notified: number; // personnes prévenues par email (réservations + liste d'attente)
  refunded: number; // remboursements Stripe faits automatiquement
  toRefund: { name: string; email: string; amount: number }[]; // payées hors Stripe ou remboursement Stripe en échec
  emailErrors: number;
};

// Annule tout un événement : plus de réservations possibles, chaque personne inscrite est prévenue,
// les paiements en ligne sont remboursés, les paiements faits autrement sont listés pour l'équipe.
export class AlreadyCancelledError extends Error {
  constructor() {
    super("Cet événement est déjà annulé (ou l'annulation est en cours)");
  }
}

export async function cancelEvent(id_event: number, message?: string): Promise<CancelSummary> {
  // Passage en "Annulé" atomique : si deux annulations partent en même temps (double clic), une seule continue
  const { count } = await prisma.event.updateMany({
    where: { id_event, status: { not: "CANCELLED" } },
    data: { status: "CANCELLED" },
  });
  if (count === 0) throw new AlreadyCancelledError();
  const event = await prisma.event.findUniqueOrThrow({ where: { id_event } });
  const reservations = await prisma.reservation.findMany({
    where: { id_event, status: { in: ["PENDING", "PAID"] } },
  });
  const waitlist = await prisma.waitlistEntry.findMany({ where: { id_event } });
  const summary: CancelSummary = { notified: 0, refunded: 0, toRefund: [], emailErrors: 0 };

  for (const r of reservations) {
    let mode: RefundMode = "none";
    if (r.status === "PENDING") {
      // Paiement pas encore fait : on ferme la page Stripe pour qu'il ne puisse plus aboutir
      if (r.stripe_session_id && stripeEnabled()) {
        await expireCheckoutSession(r.stripe_session_id).catch((err) =>
          console.error(`Expiration Stripe impossible (réservation #${r.id_reservation}) :`, (err as Error).message),
        );
      }
      await prisma.reservation.update({ where: { id_reservation: r.id_reservation }, data: { status: "CANCELLED" } });
    } else if (r.price === 0) {
      await prisma.reservation.update({ where: { id_reservation: r.id_reservation }, data: { status: "CANCELLED" } });
    } else if (r.stripe_session_id && stripeEnabled() && (await isPaidOnline(r.stripe_session_id))) {
      try {
        await refundCheckoutSession(r.stripe_session_id);
        await prisma.reservation.update({ where: { id_reservation: r.id_reservation }, data: { status: "REFUNDED" } });
        summary.refunded++;
        mode = "stripe";
      } catch (err) {
        console.error(`Remboursement Stripe impossible (réservation #${r.id_reservation}) :`, (err as Error).message);
        summary.toRefund.push({ name: `${r.first_name} ${r.last_name}`, email: r.email, amount: r.price });
        mode = "manual";
      }
    } else {
      // Payée sur place / par virement : reste "Payée" tant que l'équipe n'a pas remboursé
      summary.toRefund.push({ name: `${r.first_name} ${r.last_name}`, email: r.email, amount: r.price });
      mode = "manual";
    }
    const ok = await sendMail(eventCancelled(r, event, mode, message));
    if (ok) summary.notified++;
    else summary.emailErrors++;
  }

  for (const w of waitlist) {
    const ok = await sendMail(waitlistEventCancelled(w, event));
    if (ok) summary.notified++;
    else summary.emailErrors++;
  }

  console.log(`Événement annulé : ${event.title} (${summary.notified} personne(s) prévenue(s), ${summary.refunded} remboursement(s) Stripe)`);
  return summary;
}
