import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { parseId, requireAdmin } from "../lib/auth.js";
import { publicPlaces, remainingPlaces } from "../lib/places.js";
import { closePastEvents } from "../lib/autoClose.js";
import { deleteUpload, imageRef } from "./uploads.js";
import { AlreadyCancelledError, cancelEvent } from "../lib/payments.js";
import { actor, securityLog } from "../lib/securityLog.js";

export const eventsRouter = Router();

export const CATEGORIES = ["SPORT", "FOOD", "SOLIDAIRE", "VOYAGE", "LIFESTYLE"] as const;
const STATUSES = ["DRAFT", "UPCOMING", "OPEN", "CLOSED", "CANCELLED"] as const;

// Un événement est "passé" s'il est CLOSED, ou si sa date (de fin, sinon de début) est dépassée
export function isPast(event: { status: string; start_at: Date; end_at: Date | null }, now = new Date()) {
  return event.status === "CLOSED" || (event.end_at ?? event.start_at) < now;
}

// Routes publiques

// ?when=upcoming (par défaut) ou ?when=past · ?category=SPORT
eventsRouter.get("/", async (req, res) => {
  const category = z.enum(CATEGORIES).optional().safeParse(req.query.category);
  if (!category.success) return res.status(400).json({ error: "Catégorie invalide" });
  const when = z.enum(["upcoming", "past"]).default("upcoming").safeParse(req.query.when);
  if (!when.success) return res.status(400).json({ error: "Paramètre when invalide (upcoming ou past)" });

  const now = new Date();
  const byCategory = category.data ? { category: category.data } : {};

  if (when.data === "upcoming") {
    const events = await prisma.event.findMany({
      where: {
        ...byCategory,
        status: { in: ["OPEN", "UPCOMING"] },
        OR: [{ end_at: { gte: now } }, { end_at: null, start_at: { gte: now } }],
      },
      orderBy: { start_at: "asc" },
    });
    // On ajoute la disponibilité (places restantes / dernières places / complet) à chaque événement
    return res.json(await Promise.all(events.map(async (e) => ({ ...e, ...(await publicPlaces(e)) }))));
  }

  const events = await prisma.event.findMany({
    where: {
      ...byCategory,
      status: { notIn: ["DRAFT", "CANCELLED"] },
      OR: [{ status: "CLOSED" }, { end_at: { lt: now } }, { end_at: null, start_at: { lt: now } }],
    },
    orderBy: { start_at: "desc" },
    include: { _count: { select: { photos: true } } },
  });
  res.json(events);
});

// Routes admin (déclarées avant "/:slug" pour plus de lisibilité)

// Tous les événements, brouillons compris
eventsRouter.get("/admin/all", requireAdmin, async (_req, res) => {
  await closePastEvents(); // statuts toujours à jour, sans attendre la vérification automatique
  const events = await prisma.event.findMany({
    orderBy: { start_at: "desc" },
    include: { _count: { select: { reservations: true, waitlist: true } } },
  });
  // L'admin voit toujours le nombre exact de places restantes
  res.json(
    await Promise.all(events.map(async (e) => ({ ...e, remaining: await remainingPlaces(e.id_event, e.nbr_place) }))),
  );
});

eventsRouter.get("/:slug", async (req, res) => {
  const event = await prisma.event.findUnique({ where: { slug: req.params.slug } });
  if (!event || event.status === "DRAFT") {
    return res.status(404).json({ error: "Événement introuvable" });
  }
  res.json({
    ...event,
    past: isPast(event),
    ...(await publicPlaces(event)),
  });
});

// Vérification des données envoyées pour créer ou modifier un événement
const eventSchema = z.object({
  title: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/, "minuscules, chiffres et tirets uniquement"),
  start_at: z.coerce.date(),
  end_at: z.coerce.date().nullish(),
  price: z.number().int().min(0), // en centimes
  image: imageRef.nullish(), // adresse web ou image envoyée depuis l'admin
  status: z.enum(STATUSES).default("DRAFT"),
  category: z.enum(CATEGORIES),
  description: z.string().min(1),
  lieu: z.string().min(1),
  nbr_place: z.number().int().min(1),
  level: z.string().nullish(),
  dress_code: z.string().trim().max(200).nullish(),
  programme: z.string().trim().max(3000).nullish(), // une activité par ligne
  prestataires: z.string().trim().max(3000).nullish(), // un prestataire par ligne
});

eventsRouter.post("/", requireAdmin, async (req, res) => {
  const parsed = eventSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: z.flattenError(parsed.error) });

  const exists = await prisma.event.findUnique({ where: { slug: parsed.data.slug } });
  if (exists) return res.status(409).json({ error: "Un événement avec ce slug existe déjà" });

  const event = await prisma.event.create({ data: parsed.data });
  securityLog("event_created", { ...actor(req, res.locals), id_event: event.id_event, title: event.title });
  res.status(201).json(event);
});

// Modification d'un événement
eventsRouter.put("/:id", requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "ID invalide" });

  // Sans .default() pour le statut : une modification qui ne l'envoie pas ne doit pas repasser l'événement en brouillon
  const parsed = eventSchema.extend({ status: z.enum(STATUSES).optional() }).partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: z.flattenError(parsed.error) });

  const exists = await prisma.event.findUnique({ where: { id_event: id } });
  if (!exists) return res.status(404).json({ error: "Événement introuvable" });

  if (parsed.data.slug && parsed.data.slug !== exists.slug) {
    const taken = await prisma.event.findUnique({ where: { slug: parsed.data.slug } });
    if (taken) return res.status(409).json({ error: "Un événement avec ce slug existe déjà" });
  }

  const event = await prisma.event.update({ where: { id_event: id }, data: parsed.data });
  // L'ancienne image envoyée est supprimée si elle a été remplacée
  if (parsed.data.image !== undefined && parsed.data.image !== exists.image) await deleteUpload(exists.image);
  securityLog("event_updated", { ...actor(req, res.locals), id_event: id, fields: Object.keys(parsed.data) });
  res.json(event);
});

// Annulation d'un événement : participantes prévenues par email, paiements en ligne remboursés
eventsRouter.post("/:id/cancel", requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "ID invalide" });
  const parsed = z.object({ message: z.string().trim().max(1000).optional() }).safeParse(req.body ?? {});
  if (!parsed.success) return res.status(400).json({ error: "Message trop long (1000 caractères maximum)" });

  const event = await prisma.event.findUnique({ where: { id_event: id } });
  if (!event) return res.status(404).json({ error: "Événement introuvable" });
  if (event.status === "CANCELLED") return res.status(409).json({ error: "Cet événement est déjà annulé" });
  if (isPast(event)) return res.status(409).json({ error: "Cet événement est déjà terminé" });

  try {
    const summary = await cancelEvent(id, parsed.data.message || undefined);
    securityLog("event_cancelled", { ...actor(req, res.locals), id_event: id, title: event.title, ...summary });
    res.json(summary);
  } catch (err) {
    if (err instanceof AlreadyCancelledError) return res.status(409).json({ error: err.message });
    throw err;
  }
});

// Suppression d'un événement
eventsRouter.delete("/:id", requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "ID invalide" });

  // On vérifie AVANT de supprimer (avant, la route supprimait directement)
  const event = await prisma.event.findUnique({
    where: { id_event: id },
    include: { _count: { select: { reservations: true } } },
  });
  if (!event) return res.status(404).json({ error: "Événement introuvable" });

  // On ne peut pas supprimer un événement qui a des réservations
  if (event._count.reservations > 0) {
    return res.status(409).json({ error: "Cet événement a des réservations, passez-le en CLOSED" });
  }

  await prisma.event.delete({ where: { id_event: id } });
  securityLog("event_deleted", { ...actor(req, res.locals), id_event: id, title: event.title });
  await deleteUpload(event.image);
  res.status(204).end();
});
