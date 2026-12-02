import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { prisma } from "./prisma.js";

export const SESSION_COOKIE = "sudettes_session";
const SESSION_DAYS = 7;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET manquant dans backend/.env");
  return s;
}

// Mot de passe -> "sel:hash" (scrypt, inclus dans Node, pas besoin de bcrypt)
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

// Jeton de session signé : "idUser.version.expiration.signature"
// "version" = session_version du compte : l'augmenter (déconnexion, nouveau mot de passe) invalide tous les jetons émis avant.
function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createSessionToken(id_user: number, version: number) {
  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = `${id_user}.${version}.${exp}`;
  return { token: `${payload}.${sign(payload)}`, maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 };
}

export function readSessionToken(token: string | undefined) {
  if (!token) return null;
  const [id, version, exp, signature, extra] = token.split(".");
  if (!id || !version || !exp || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(`${id}.${version}.${exp}`));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (Number(exp) < Date.now()) return null;
  const id_user = Number(id);
  const v = Number(version);
  return Number.isInteger(id_user) && Number.isInteger(v) ? { id_user, version: v } : null;
}

// Middleware : bloque la route si l'admin n'est pas connecté, si son compte n'existe plus,
// ou si sa session a été révoquée (déconnexion ou changement de mot de passe)
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const session = readSessionToken(req.cookies?.[SESSION_COOKIE]);
  if (!session) return res.status(401).json({ error: "Connexion requise" });
  const user = await prisma.user.findUnique({
    where: { id_user: session.id_user },
    select: { session_version: true },
  });
  if (!user || user.session_version !== session.version) {
    return res.status(401).json({ error: "Session expirée, reconnectez-vous" });
  }
  res.locals.id_user = session.id_user;
  next();
}

// Déconnecte toutes les sessions ouvertes de ce compte
export async function revokeSessions(id_user: number) {
  await prisma.user.update({ where: { id_user }, data: { session_version: { increment: 1 } } });
}

// Même durée de vérification que l'email existe ou non : on ne peut pas deviner l'email admin au chronomètre
let dummyHash: string | undefined;
export function verifyPasswordOrDummy(password: string, stored: string | undefined) {
  if (stored) return verifyPassword(password, stored);
  dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
  verifyPassword(password, dummyHash);
  return false;
}

// Mot de passe admin acceptable : 12 caractères minimum, pas une valeur d'exemple
const WEAK_PASSWORDS = ["sudettes-admin", "motdepasse", "password", "admin", "123456789012"];
export function passwordProblem(password: string) {
  if (password.length < 12) return "12 caractères minimum";
  if (WEAK_PASSWORDS.includes(password.toLowerCase())) return "mot de passe d'exemple, trop connu";
  return null;
}

// Au démarrage en production : refuse de tourner avec un secret de session faible ou d'exemple
export function checkProductionSecrets() {
  if (process.env.NODE_ENV !== "production") return;
  const s = process.env.SESSION_SECRET ?? "";
  if (s.length < 32 || s.startsWith("changez-moi")) {
    throw new Error("SESSION_SECRET trop court ou d'exemple : mettez au moins 32 caractères aléatoires dans backend/.env");
  }
}

export function parseId(raw: unknown) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}
