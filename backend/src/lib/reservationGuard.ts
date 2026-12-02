// Protection contre le blocage de places sans payer.
// - une même connexion (IP) ne peut pas garder plus de MAX_PENDING_PLACES places "en attente" en même temps
// - une nouvelle réservation remplace la précédente réservation en attente de la même personne (même email, même événement)
// - "Annuler" sur la page Stripe libère les places tout de suite (lien signé, voir abandonToken)
// Le suivi par IP est en mémoire : il repart de zéro au redémarrage du serveur, ce qui est sans gravité.
import { createHmac, timingSafeEqual } from "node:crypto";

// = le maximum d'une réservation : on peut toujours réserver 10 places d'un coup, mais pas en bloquer davantage
export const MAX_PENDING_PLACES = 10;

const pendingByIp = new Map<string, Map<number, { quantity: number; until: number }>>();

// Places encore "en attente" pour cette IP
export function pendingPlaces(ip: string) {
  const entries = pendingByIp.get(ip);
  if (!entries) return 0;
  const now = Date.now();
  let total = 0;
  for (const [id, e] of entries) {
    if (e.until < now) entries.delete(id);
    else total += e.quantity;
  }
  if (entries.size === 0) pendingByIp.delete(ip);
  return total;
}

export function trackPending(ip: string, id_reservation: number, quantity: number, minutes: number) {
  const entries = pendingByIp.get(ip) ?? new Map();
  entries.set(id_reservation, { quantity, until: Date.now() + minutes * 60_000 });
  pendingByIp.set(ip, entries);
}

// La réservation n'est plus "en attente" (payée, annulée, expirée) : elle ne compte plus
export function releasePending(id_reservation: number) {
  for (const [ip, entries] of pendingByIp) {
    if (entries.delete(id_reservation) && entries.size === 0) pendingByIp.delete(ip);
  }
}

// Jeton qui autorise uniquement l'abandon de CETTE réservation (mis dans le lien "retour" de la page Stripe)
export function abandonToken(id_reservation: number) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET manquant dans backend/.env");
  return createHmac("sha256", secret).update(`abandon:${id_reservation}`).digest("base64url").slice(0, 32);
}

export function checkAbandonToken(id_reservation: number, token: string) {
  const expected = Buffer.from(abandonToken(id_reservation));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
