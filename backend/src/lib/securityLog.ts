// Journal de sécurité : connexions, blocages et actions sensibles de l'admin.
// Une ligne JSON par événement dans backend/logs/security.log (non versionné), et un résumé dans la console.
// Alerte par email à l'équipe (TEAM_EMAIL) si les connexions ratées s'accumulent.
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sendMail } from "./mailer.js";

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../logs");
const FILE = path.join(DIR, "security.log");

export type SecurityEvent =
  | "login_ok"
  | "login_failed"
  | "logout"
  | "rate_limited"
  | "event_created"
  | "event_updated"
  | "event_deleted"
  | "event_cancelled"
  | "reservation_status"
  | "reservation_refunded"
  | "reservation_deleted"
  | "photo_deleted"
  | "waitlist_deleted";

export function securityLog(event: SecurityEvent, details: Record<string, unknown> = {}) {
  // "event" en dernier : un détail nommé "event" ne peut pas écraser le type d'événement
  const line = JSON.stringify({ at: new Date().toISOString(), ...details, event });
  console.log(`[sécurité] ${line}`);
  mkdir(DIR, { recursive: true })
    .then(() => appendFile(FILE, line + "\n"))
    .catch((err) => console.error("Journal de sécurité impossible à écrire :", (err as Error).message));
  if (event === "login_failed") watchFailedLogins();
}

// Alerte : 5 connexions ratées ou plus en 15 minutes (toutes IP confondues), au plus une alerte par heure
const ALERT_THRESHOLD = 5;
const WINDOW_MS = 15 * 60_000;
const ALERT_EVERY_MS = 60 * 60_000;
let failures: number[] = [];
let lastAlert = 0;

function watchFailedLogins() {
  const now = Date.now();
  failures = failures.filter((t) => t > now - WINDOW_MS);
  failures.push(now);
  if (failures.length < ALERT_THRESHOLD || now - lastAlert < ALERT_EVERY_MS) return;
  lastAlert = now;
  const to = process.env.TEAM_EMAIL;
  if (!to) return;
  const text = `${failures.length} tentatives de connexion ratées à l'espace admin en moins de 15 minutes.\n\nSi ce n'est pas vous, quelqu'un essaie peut-être de deviner le mot de passe. Les tentatives sont bloquées après 10 essais par adresse IP. Détails dans backend/logs/security.log.\n\nPar précaution, vous pouvez changer le mot de passe admin (ADMIN_PASSWORD puis npm run admin:set).`;
  void sendMail({
    to,
    subject: "Alerte sécurité : connexions ratées à l'admin",
    text,
    html: `<p>${text.replace(/\n/g, "<br>")}</p>`,
  });
}

// Petit raccourci pour les routes admin : qui a fait l'action, depuis quelle IP
export function actor(req: { ip?: string }, locals: Record<string, unknown>) {
  return { admin: locals.id_user, ip: req.ip };
}
