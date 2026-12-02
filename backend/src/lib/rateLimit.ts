import { securityLog } from "./securityLog.js";
import type { NextFunction, Request, Response } from "express";

// Limiteur simple en mémoire : au plus `max` requêtes par IP sur `windowMs`.
// Suffisant pour un seul serveur ; à remplacer par Redis si on en lance plusieurs.
export function rateLimit({ name, windowMs, max, message }: { name: string; windowMs: number; max: number; message: string }) {
  const hits = new Map<string, { count: number; reset: number }>();

  // Nettoyage régulier pour ne pas garder les vieilles IP en mémoire
  setInterval(() => {
    const now = Date.now();
    for (const [ip, h] of hits) if (h.reset < now) hits.delete(ip);
  }, windowMs).unref();

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip ?? "inconnue";
    const now = Date.now();
    let h = hits.get(ip);
    if (!h || h.reset < now) {
      h = { count: 0, reset: now + windowMs };
      hits.set(ip, h);
    }
    h.count++;
    if (h.count === max + 1) securityLog("rate_limited", { limiter: name, ip, path: req.originalUrl });
    if (h.count > max) {
      res.setHeader("Retry-After", Math.ceil((h.reset - now) / 1000));
      return res.status(429).json({ error: message });
    }
    next();
  };
}

const MIN = 60 * 1000;

// Connexion admin : 10 essais / 15 min
export const loginLimiter = rateLimit({
  name: "login",
  windowMs: 15 * MIN,
  max: 10,
  message: "Trop de tentatives de connexion. Réessayez dans quelques minutes.",
});

// Réservations : 3 / 10 min par IP (en plus de la limite de places en attente, voir reservationGuard.ts)
export const reservationLimiter = rateLimit({
  name: "reservation",
  windowMs: 10 * MIN,
  max: 3,
  message: "Trop de réservations envoyées. Réessayez dans quelques minutes.",
});

// Formulaires publics (contact, liste d'attente) : 10 envois / 10 min
export const formLimiter = rateLimit({
  name: "form",
  windowMs: 10 * MIN,
  max: 10,
  message: "Trop de demandes envoyées. Réessayez dans quelques minutes.",
});
