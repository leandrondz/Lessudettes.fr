import { actor, securityLog } from "../lib/securityLog.js";
import { formLimiter } from "../lib/rateLimit.js";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { parseId, requireAdmin } from "../lib/auth.js";
import { remainingPlaces } from "../lib/places.js";
import { isPast } from "./events.js";
import { sendMail } from "../lib/mailer.js";
import { waitlistJoined, waitlistSpotAvailable } from "../lib/emails.js";

export const waitlistRouter = Router();

const entrySchema = z.object({
  id_event: z.number().int().positive(),
  first_name: z.string().trim().min(1),
  last_name: z.string().trim().min(1),
  email: z.email(),
  quantity: z.number().int().min(1).max(10),
});

// S'inscrire sur la liste d'attente d'un événement complet
waitlistRouter.post("/", formLimiter, async (req, res) => {
  const parsed = entrySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: z.flattenError(parsed.error) });
  const data = { ...parsed.data, email: parsed.data.email.toLowerCase() };

  const event = await prisma.event.findUnique({ where: { id_event: data.id_event } });
  if (!event || event.status === "DRAFT") return res.status(404).json({ error: "Événement introuvable" });
  if (event.status !== "OPEN" || isPast(event)) {
    return res.status(409).json({ error: "La liste d'attente n'est pas ouverte pour cet événement" });
  }
  if ((await remainingPlaces(event.id_event, event.nbr_place)) > 0) {
    return res.status(409).json({ error: "Des places se sont libérées : réservez directement !" });
  }

  const already = await prisma.waitlistEntry.findUnique({
    where: { id_event_email: { id_event: data.id_event, email: data.email } },
  });
  if (already) return res.status(409).json({ error: "Vous êtes déjà sur la liste d'attente de cet événement" });

  const entry = await prisma.waitlistEntry.create({ data });
  const position = await prisma.waitlistEntry.count({
    where: { id_event: data.id_event, created_at: { lte: entry.created_at } },
  });
  const email_sent = await sendMail(waitlistJoined({ ...entry, position }, event));
  res.status(201).json({ ...entry, position, email_sent });
});

// Admin : prévenir par email qu'une place s'est libérée
waitlistRouter.post("/:id/notify", requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "ID invalide" });

  const entry = await prisma.waitlistEntry.findUnique({ where: { id_waitlist: id }, include: { event: true } });
  if (!entry) return res.status(404).json({ error: "Inscription introuvable" });

  if (!(await sendMail(waitlistSpotAvailable(entry, entry.event)))) {
    return res.status(502).json({ error: "L'email n'a pas pu être envoyé, vérifiez la configuration SMTP" });
  }
  res.json(await prisma.waitlistEntry.update({ where: { id_waitlist: id }, data: { notified_at: new Date() } }));
});

// Admin : toutes les inscriptions, par événement puis par ordre d'arrivée
waitlistRouter.get("/", requireAdmin, async (_req, res) => {
  res.json(
    await prisma.waitlistEntry.findMany({
      orderBy: [{ id_event: "asc" }, { created_at: "asc" }],
      include: { event: { select: { title: true, slug: true } } },
    }),
  );
});

// Admin : retirer quelqu'un de la liste (prévenu, a réservé, s'est désisté…)
waitlistRouter.delete("/:id", requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "ID invalide" });

  const exists = await prisma.waitlistEntry.findUnique({ where: { id_waitlist: id } });
  if (!exists) return res.status(404).json({ error: "Inscription introuvable" });

  await prisma.waitlistEntry.delete({ where: { id_waitlist: id } });
  securityLog("waitlist_deleted", { ...actor(req, res.locals), waitlist: id });
  res.status(204).end();
});
