import { prisma } from "./prisma.js";

// Fréquence de la vérification automatique
const EVERY_MS = 60_000; // toutes les minutes

// Passe automatiquement en CLOSED ("Terminé") les événements dont la date est dépassée :
// date de fin dépassée, ou date de début dépassée s'il n'y a pas de date de fin.
// Les brouillons (DRAFT) ne sont pas touchés.
export async function closePastEvents(now = new Date()) {
  const { count } = await prisma.event.updateMany({
    where: {
      status: { in: ["OPEN", "UPCOMING"] },
      OR: [{ end_at: { lt: now } }, { end_at: null, start_at: { lt: now } }],
    },
    data: { status: "CLOSED" },
  });
  if (count > 0) console.log(`${count} événement(s) passé(s) automatiquement en "Terminé"`);
  return count;
}

// Lance la vérification au démarrage du serveur, puis toutes les minutes
export function startAutoClose() {
  const run = () => closePastEvents().catch((err) => console.error("Clôture automatique impossible :", err));
  void run();
  const timer = setInterval(run, EVERY_MS);
  timer.unref(); // n'empêche pas le serveur de s'arrêter
}
