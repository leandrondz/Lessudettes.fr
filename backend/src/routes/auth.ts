import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { SESSION_COOKIE, createSessionToken, requireAdmin, verifyPassword } from "../lib/auth.js";

export const authRouter = Router();

const loginSchema = z.object({ email: z.email(), password: z.string().min(1) });

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Email ou mot de passe manquant" });

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return res.status(401).json({ error: "Email ou mot de passe incorrect" });
  }

  const { token, maxAge } = createSessionToken(user.id_user);
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge,
  });
  res.json({ id_user: user.id_user, email: user.email, name: user.name });
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(SESSION_COOKIE);
  res.status(204).end();
});

authRouter.get("/me", requireAdmin, async (_req, res) => {
  const user = await prisma.user.findUnique({
    where: { id_user: res.locals.id_user as number },
    select: { id_user: true, email: true, name: true },
  });
  if (!user) return res.status(401).json({ error: "Connexion requise" });
  res.json(user);
});
