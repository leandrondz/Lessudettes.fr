import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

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

// Jeton de session signé : "idUser.expiration.signature"
function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createSessionToken(id_user: number) {
  const exp = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = `${id_user}.${exp}`;
  return { token: `${payload}.${sign(payload)}`, maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 };
}

export function readSessionToken(token: string | undefined) {
  if (!token) return null;
  const [id, exp, signature] = token.split(".");
  if (!id || !exp || !signature) return null;
  const expected = Buffer.from(sign(`${id}.${exp}`));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (Number(exp) < Date.now()) return null;
  const id_user = Number(id);
  return Number.isInteger(id_user) ? id_user : null;
}

// Middleware : bloque la route si l'admin n'est pas connecté
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const id_user = readSessionToken(req.cookies?.[SESSION_COOKIE]);
  if (!id_user) return res.status(401).json({ error: "Connexion requise" });
  res.locals.id_user = id_user;
  next();
}

export function parseId(raw: unknown) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}
