import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { loginLimiter } from "../lib/rateLimit.js";
import {
  SESSION_COOKIE,
  createSessionToken,
  readSessionToken,
  requireAdmin,
  revokeSessions,
  verifyPasswordOrDummy,
} from "../lib/auth.js";
import { securityLog } from "../lib/securityLog.js";

export const authRouter = Router();

const loginSchema = z.object({ email: z.email(), password: z.string().min(1) });

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
});

authRouter.post("/login", loginLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Email ou mot de passe manquant" });

  const email = parsed.data.email.toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  // Vérification faite même si l'email n'existe pas : même temps de réponse dans les deux cas
  if (!verifyPasswordOrDummy(parsed.data.password, user?.password_hash) || !user) {
    securityLog("login_failed", { email, ip: req.ip });
    return res.status(401).json({ error: "Email ou mot de passe incorrect" });
  }

  const { token, maxAge } = createSessionToken(user.id_user, user.session_version);
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge });
  securityLog("login_ok", { admin: user.id_user, ip: req.ip });
  res.json({ id_user: user.id_user, email: user.email, name: user.name });
});

// Déconnexion : le jeton est révoqué côté serveur (toutes les sessions de ce compte sont fermées)
authRouter.post("/logout", async (req, res) => {
  const session = readSessionToken(req.cookies?.[SESSION_COOKIE]);
  if (session) {
    const user = await prisma.user.findUnique({ where: { id_user: session.id_user }, select: { session_version: true } });
    if (user && user.session_version === session.version) {
      await revokeSessions(session.id_user);
      securityLog("logout", { admin: session.id_user, ip: req.ip });
    }
  }
  res.clearCookie(SESSION_COOKIE, cookieOptions());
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
