import { formLimiter } from "../lib/rateLimit.js";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { parseId, requireAdmin } from "../lib/auth.js";
import { sendMail } from "../lib/mailer.js";
import { contactReply, contactToTeam } from "../lib/emails.js";
import { formspreeEnabled, sendToFormspree } from "../lib/formspree.js";

export const contactRouter = Router();

const messageSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email(),
  message: z.string().trim().min(5).max(5000),
});

contactRouter.post("/", formLimiter, async (req, res) => {
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: z.flattenError(parsed.error) });

  // 1. Toujours enregistré dans la base (onglet Messages de l'admin)
  await prisma.contactMessage.create({ data: parsed.data });

  // 2. L'équipe est prévenue par email : via Formspree s'il est configuré, sinon par notre propre SMTP.
  //    Si Formspree échoue, on se rabat sur le SMTP pour ne rien perdre.
  const viaFormspree = formspreeEnabled() && (await sendToFormspree(parsed.data));
  if (!viaFormspree) await sendMail(contactToTeam(parsed.data));

  res.status(201).json({ ok: true });
});

contactRouter.get("/", requireAdmin, async (_req, res) => {
  res.json(await prisma.contactMessage.findMany({ orderBy: { created_at: "desc" } }));
});

// Admin : marquer un message comme lu / non lu
contactRouter.patch("/:id", requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "ID invalide" });

  const parsed = z.object({ read: z.boolean() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: z.flattenError(parsed.error) });

  const exists = await prisma.contactMessage.findUnique({ where: { id_message: id } });
  if (!exists) return res.status(404).json({ error: "Message introuvable" });

  res.json(await prisma.contactMessage.update({ where: { id_message: id }, data: parsed.data }));
});

// Admin : répondre par email à un message (le message passe en "lu")
contactRouter.post("/:id/reply", requireAdmin, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "ID invalide" });

  const parsed = z.object({ reply: z.string().trim().min(2).max(5000) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "La réponse est vide" });

  const message = await prisma.contactMessage.findUnique({ where: { id_message: id } });
  if (!message) return res.status(404).json({ error: "Message introuvable" });

  if (!(await sendMail(contactReply(message, parsed.data.reply)))) {
    return res.status(502).json({ error: "L'email n'a pas pu être envoyé, vérifiez la configuration SMTP" });
  }
  res.json(
    await prisma.contactMessage.update({
      where: { id_message: id },
      data: { reply: parsed.data.reply, replied_at: new Date(), read: true },
    }),
  );
});
