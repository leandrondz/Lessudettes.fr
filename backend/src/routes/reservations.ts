import { actor, securityLog } from "../lib/securityLog.js";
import { reservationLimiter } from "../lib/rateLimit.js";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { parseId, requireAdmin } from "../lib/auth.js";
import { remainingPlaces } from "../lib/places.js";
import { isPast } from "./events.js";
import { sendMail } from "../lib/mailer.js";
import { reservationCancelled, reservationConfirmed, reservationReceived } from "../lib/emails.js";
import { createCheckoutSession, getCheckoutSession, stripeEnabled } from "../lib/stripe.js";
import { abandonReservation, markReservationPaid, refundReservation } from "../lib/payments.js";
import { holdMinutes } from "../lib/places.js";
import { abandonToken, checkAbandonToken, MAX_PENDING_PLACES, pendingPlaces, trackPending } from "../lib/reservationGuard.js";

export const reservationsRouter = Router();

const reservationSchema = z.object({
  id_event: z.number().int().positive(),
  first_name: z.string().trim().min(1),
  last_name: z.string().trim().min(1),
  email: z.email(),
  quantity: z.number().int().min(1).max(10),
});

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Créer une réservation : bloque les places le temps du paiement (statut PENDING)
// - événement gratuit : confirmée tout de suite
// - Stripe activé : renvoie checkout_url, la page de paiement Stripe
// - sinon : l'équipe valide le paiement à la main dans l'admin
reservationsRouter.post("/", reservationLimiter, async (req, res) => {
  const parsed = reservationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: z.flattenError(parsed.error) });
  const data = { ...parsed.data, email: parsed.data.email.toLowerCase() };
  const ip = req.ip ?? "inconnue";

  // La même personne refait une réservation (ex. après avoir annulé le paiement) : l'ancienne est remplacée
  const previous = await prisma.reservation.findMany({
    where: { id_event: data.id_event, email: data.email, status: "PENDING" },
    select: { id_reservation: true },
  });
  for (const p of previous) await abandonReservation(p.id_reservation);

  // Pas plus de MAX_PENDING_PLACES places en attente de paiement par connexion
  if (pendingPlaces(ip) + data.quantity > MAX_PENDING_PLACES) {
    return res.status(429).json({
      error: `Vous avez déjà des places en attente de paiement. Finalisez ou annulez ce paiement avant d'en réserver d'autres (${MAX_PENDING_PLACES} places en attente maximum).`,
    });
  }

  try {
    // Transaction "Serializable" : deux personnes ne peuvent pas prendre les dernières places en même temps
    const { reservation, event } = await prisma.$transaction(
      async (tx) => {
        const event = await tx.event.findUnique({ where: { id_event: data.id_event } });
        if (!event || event.status === "DRAFT") throw new HttpError(404, "Événement introuvable");
        if (event.status !== "OPEN") throw new HttpError(409, "Les réservations ne sont pas ouvertes");
        if (isPast(event)) throw new HttpError(409, "Cet événement est terminé");

        const remaining = await remainingPlaces(event.id_event, event.nbr_place, tx);
        if (remaining < data.quantity) {
          throw new HttpError(
            409,
            remaining <= 0
              ? "C'est complet ! Inscrivez-vous sur la liste d'attente."
              : "Il ne reste pas assez de places pour cette quantité, essayez avec moins de places.",
          );
        }

        const reservation = await tx.reservation.create({
          data: { ...data, price: event.price * data.quantity },
        });
        return { reservation, event };
      },
      { isolationLevel: "Serializable" },
    );
    // Gratuit : rien à payer, la place est confirmée directement
    if (reservation.price === 0) {
      await markReservationPaid(reservation.id_reservation);
      return res.status(201).json({ ...reservation, status: "PAID" });
    }

    if (stripeEnabled()) {
      try {
        const cancelQuery = `&r=${reservation.id_reservation}&t=${abandonToken(reservation.id_reservation)}`;
        const session = await createCheckoutSession({ reservation, event, cancelQuery });
        await prisma.reservation.update({
          where: { id_reservation: reservation.id_reservation },
          data: { stripe_session_id: session.id },
        });
        trackPending(ip, reservation.id_reservation, reservation.quantity, holdMinutes());
        return res.status(201).json({ ...reservation, checkout_url: session.url });
      } catch (err) {
        // Stripe injoignable : on libère les places et on prévient la personne
        console.error("Création du paiement Stripe impossible :", (err as Error).message);
        await prisma.reservation.update({ where: { id_reservation: reservation.id_reservation }, data: { status: "CANCELLED" } });
        return res.status(502).json({ error: "Le paiement en ligne est momentanément indisponible. Réessayez dans quelques minutes." });
      }
    }

    trackPending(ip, reservation.id_reservation, reservation.quantity, holdMinutes());
    // Sans paiement en ligne : email "demande enregistrée" (n'empêche pas la réservation si l'envoi échoue)
    const email_sent = await sendMail(reservationReceived(reservation, event));
    res.status(201).json({ ...reservation, email_sent });
  } catch (err) {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    throw err;
  }
});

// "Annuler" sur la page Stripe : libère les places tout de suite (lien signé, propre à cette réservation)
reservationsRouter.post("/:id/abandon", async (req, res) => {
  const id = parseId(req.params.id);
  const token = typeof req.body?.token === "string" ? req.body.token : "";
  if (!id || !checkAbandonToken(id, token)) return res.status(403).json({ error: "Lien invalide" });
  res.json({ released: await abandonReservation(id) });
});

// Retour de la page de paiement Stripe : on vérifie le paiement auprès de Stripe
// (le webhook le fait aussi ; ceci permet d'afficher le résultat tout de suite, même sans webhook en local)
reservationsRouter.get("/checkout/:session", async (req, res) => {
  if (!stripeEnabled()) return res.status(404).json({ error: "Paiement en ligne non activé" });
  const reservation = await prisma.reservation.findUnique({
    where: { stripe_session_id: req.params.session },
    include: { event: { select: { title: true, slug: true } } },
  });
  if (!reservation) return res.status(404).json({ error: "Paiement introuvable" });

  if (reservation.status === "PENDING") {
    const session = await getCheckoutSession(req.params.session);
    if (session.payment_status === "paid") {
      await markReservationPaid(reservation.id_reservation);
      reservation.status = "PAID";
    }
  }
  const { first_name, quantity, price, status, event } = reservation;
  res.json({ first_name, quantity, price, status, event });
});

// Admin : liste de toutes les réservations
reservationsRouter.get("/", requireAdmin, async (_req, res) => {
  res.json(
    await prisma.reservation.findMany({
      orderBy: { created_at: "desc" },
      include: { event: { select: { title: true, slug: true } } },
    }),
  );
});

// Admin : changer le statut à la main (paiement sur place, virement, annulation…)
reservationsRouter.patch("/:id", requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "ID invalide" });

  const parsed = z.object({ status: z.enum(["PENDING", "PAID", "CANCELLED", "REFUNDED"]) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: z.flattenError(parsed.error) });

  const exists = await prisma.reservation.findUnique({ where: { id_reservation: id }, include: { event: true } });
  if (!exists) return res.status(404).json({ error: "Réservation introuvable" });

  // Remboursement : automatique via Stripe si payé en ligne, sinon enregistré (l'équipe a remboursé elle-même)
  if (parsed.data.status === "REFUNDED") {
    if (exists.status === "REFUNDED") return res.status(409).json({ error: "Déjà remboursée (ou remboursement en cours)" });
    if (exists.status !== "PAID") return res.status(409).json({ error: "Seule une réservation payée peut être remboursée" });
    try {
      const refunded = await refundReservation(id);
      securityLog("reservation_refunded", { ...actor(req, res.locals), reservation: id, amount: exists.price, email: exists.email });
      return res.json(refunded);
    } catch (err) {
      console.error("Remboursement impossible :", (err as Error).message);
      return res.status(502).json({ error: `Remboursement impossible : ${(err as Error).message}` });
    }
  }

  const updated = await prisma.reservation.update({ where: { id_reservation: id }, data: parsed.data });
  securityLog("reservation_status", { ...actor(req, res.locals), reservation: id, from: exists.status, to: parsed.data.status });

  // On prévient la personne quand sa réservation est confirmée (payée) ou annulée
  let email_sent = false;
  if (parsed.data.status !== exists.status) {
    if (parsed.data.status === "PAID") email_sent = await sendMail(reservationConfirmed(updated, exists.event));
    if (parsed.data.status === "CANCELLED") email_sent = await sendMail(reservationCancelled(updated, exists.event));
  }
  res.json({ ...updated, email_sent });
});

// Admin : supprimer définitivement une réservation annulée ou remboursée (ex. réservations de test)
// Une réservation en attente ou payée ne se supprime pas : on l'annule ou on la rembourse d'abord.
reservationsRouter.delete("/:id", requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "ID invalide" });
  const { count } = await prisma.reservation.deleteMany({
    where: { id_reservation: id, status: { in: ["CANCELLED", "REFUNDED"] } },
  });
  if (count === 0) {
    return res.status(409).json({ error: "Seule une réservation annulée ou remboursée peut être supprimée" });
  }
  securityLog("reservation_deleted", { ...actor(req, res.locals), reservation: id });
  res.status(204).end();
});
