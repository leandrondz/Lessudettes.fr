import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { parseId, requireAdmin } from "../lib/auth.js";
import { remainingPlaces } from "../lib/places.js";
import { isPast } from "./events.js";
import { sendMail } from "../lib/mailer.js";
import { reservationCancelled, reservationConfirmed, reservationReceived } from "../lib/emails.js";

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

// Créer une réservation : bloque les places 15 min (statut PENDING)
reservationsRouter.post("/", async (req, res) => {
  const parsed = reservationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: z.flattenError(parsed.error) });
  const data = parsed.data;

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
    // Email de confirmation de la demande (n'empêche pas la réservation si l'envoi échoue)
    const email_sent = await sendMail(reservationReceived(reservation, event));
    res.status(201).json({ ...reservation, email_sent });
  } catch (err) {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    throw err;
  }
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

// Admin : changer le statut à la main (en attendant Stripe)
reservationsRouter.patch("/:id", requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "ID invalide" });

  const parsed = z.object({ status: z.enum(["PENDING", "PAID", "CANCELLED"]) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: z.flattenError(parsed.error) });

  const exists = await prisma.reservation.findUnique({ where: { id_reservation: id }, include: { event: true } });
  if (!exists) return res.status(404).json({ error: "Réservation introuvable" });

  const updated = await prisma.reservation.update({ where: { id_reservation: id }, data: parsed.data });

  // On prévient la personne quand sa réservation est confirmée (payée) ou annulée
  let email_sent = false;
  if (parsed.data.status !== exists.status) {
    if (parsed.data.status === "PAID") email_sent = await sendMail(reservationConfirmed(updated, exists.event));
    if (parsed.data.status === "CANCELLED") email_sent = await sendMail(reservationCancelled(updated, exists.event));
  }
  res.json({ ...updated, email_sent });
});
