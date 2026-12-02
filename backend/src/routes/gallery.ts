import { actor, securityLog } from "../lib/securityLog.js";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { parseId, requireAdmin } from "../lib/auth.js";
import { CATEGORIES } from "./events.js";
import { deleteUpload, imageRef } from "./uploads.js";

export const galleryRouter = Router();

// ?category=FOOD · ?event=3 (photos d'un événement)
galleryRouter.get("/", async (req, res) => {
  const category = z.enum(CATEGORIES).optional().safeParse(req.query.category);
  if (!category.success) return res.status(400).json({ error: "Catégorie invalide" });

  const id_event = req.query.event === undefined ? null : parseId(req.query.event);
  if (req.query.event !== undefined && !id_event) return res.status(400).json({ error: "Événement invalide" });

  res.json(
    await prisma.galleryPhoto.findMany({
      where: {
        ...(category.data && { category: category.data }),
        ...(id_event && { id_event }),
      },
      orderBy: [{ position: "asc" }, { created_at: "desc" }],
      include: { event: { select: { title: true, slug: true } } },
    }),
  );
});

const photoSchema = z.object({
  url: imageRef, // adresse web ou image envoyée depuis l'admin
  category: z.enum(CATEGORIES),
  id_event: z.number().int().positive().nullish(),
  position: z.number().int().default(0),
});

galleryRouter.post("/", requireAdmin, async (req, res) => {
  const parsed = photoSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: z.flattenError(parsed.error) });

  if (parsed.data.id_event) {
    const event = await prisma.event.findUnique({ where: { id_event: parsed.data.id_event } });
    if (!event) return res.status(400).json({ error: "Événement introuvable" });
  }

  res.status(201).json(await prisma.galleryPhoto.create({ data: parsed.data }));
});

galleryRouter.delete("/:id", requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "ID invalide" });

  const exists = await prisma.galleryPhoto.findUnique({ where: { id_photo: id } });
  if (!exists) return res.status(404).json({ error: "Photo introuvable" });

  await prisma.galleryPhoto.delete({ where: { id_photo: id } });
  await deleteUpload(exists.url);
  securityLog("photo_deleted", { ...actor(req, res.locals), photo: id });
  res.status(204).end();
});
