// Supprime les données d'exemple créées par `npm run db:seed` (événements, réservations et photos de démo).
// Les événements et photos créés à la main dans l'admin ne sont pas touchés.
import "dotenv/config";
import { prisma } from "../lib/prisma.js";

const DEMO_SLUGS = [
  "yoga-lever-du-soleil",
  "brunch-bavardages",
  "collecte-solidaire",
  "week-end-calanques",
  "atelier-patisserie",
  "pique-nique-vallon-des-auffes",
  "running-solidaire-corniche",
  "escapade-porquerolles",
  "soiree-karaoke",
  "atelier-poterie",
  "test-annulation", // événement créé pour tester l'annulation
  "test-blocage", // événement créé pour tester la limite de places en attente
  "test-double", // événement créé pour tester les doubles clics
];

async function main() {
  const events = await prisma.event.findMany({ where: { slug: { in: DEMO_SLUGS } }, select: { id_event: true, title: true } });
  const ids = events.map((e) => e.id_event);

  // Photos de démo : celles des événements de démo + les photos picsum.photos (images d'exemple)
  const photos = await prisma.galleryPhoto.deleteMany({
    where: { OR: [{ id_event: { in: ids } }, { url: { startsWith: "https://picsum.photos/" } }] },
  });
  const reservations = await prisma.reservation.deleteMany({ where: { id_event: { in: ids } } });
  const waitlist = await prisma.waitlistEntry.deleteMany({ where: { id_event: { in: ids } } });
  await prisma.event.deleteMany({ where: { id_event: { in: ids } } });

  console.log(`Événements supprimés (${events.length}) :`);
  for (const e of events) console.log(`  - ${e.title}`);
  console.log(`Photos supprimées : ${photos.count}`);
  console.log(`Réservations supprimées : ${reservations.count}`);
  console.log(`Inscriptions liste d'attente supprimées : ${waitlist.count}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
