// Remplit la base avec un compte admin et des données d'exemple.
// Lancer depuis la racine : npm run db:seed
import "dotenv/config";
import { prisma } from "./lib/prisma.js";
import { syncAdmin } from "./scripts/setAdmin.js";


const day = 24 * 60 * 60 * 1000;
const at = (days: number, hour: number) => {
  const d = new Date(Date.now() + days * day);
  d.setHours(hour, 0, 0, 0);
  return d;
};

async function main() {
  // Compte admin (créé, ou mis à jour avec ADMIN_EMAIL / ADMIN_PASSWORD du .env)
  await syncAdmin();

  // Événements d'exemple (seulement si la table est vide)
  if ((await prisma.event.count()) === 0) {
    await prisma.event.createMany({
      data: [
        {
          title: "Yoga au lever du soleil",
          slug: "yoga-lever-du-soleil",
          start_at: at(10, 7),
          end_at: at(10, 9),
          price: 1500,
          category: "SPORT",
          status: "OPEN",
          lieu: "Plage des Catalans, Marseille",
          nbr_place: 20,
          level: "Tous niveaux",
          description:
            "On commence la journée face à la mer avec une séance de yoga douce, suivie d'un petit-déjeuner healthy entre filles. Pensez à apporter votre tapis !",
        },
        {
          title: "Brunch & bavardages",
          slug: "brunch-bavardages",
          start_at: at(17, 11),
          end_at: at(17, 14),
          price: 3500,
          category: "FOOD",
          status: "OPEN",
          lieu: "Cours Julien, Marseille",
          nbr_place: 30,
          description:
            "Un brunch gourmand et des rencontres : viennoiseries, tartines, jus frais et good vibes. L'occasion parfaite de rencontrer la communauté des Sudettes.",
        },
        {
          title: "Collecte solidaire de printemps",
          slug: "collecte-solidaire",
          start_at: at(24, 14),
          end_at: at(24, 18),
          price: 0,
          category: "SOLIDAIRE",
          status: "OPEN",
          lieu: "La Plaine, Marseille",
          nbr_place: 50,
          description:
            "On récolte vêtements, produits d'hygiène et denrées pour les associations marseillaises. Entrée gratuite, venez avec vos dons et votre bonne humeur.",
        },
        {
          title: "Week-end aux Calanques",
          slug: "week-end-calanques",
          start_at: at(45, 9),
          end_at: at(46, 18),
          price: 12000,
          category: "VOYAGE",
          status: "UPCOMING",
          lieu: "Cassis",
          nbr_place: 12,
          level: "Randonnée intermédiaire",
          description:
            "Deux jours de randonnée, baignade et pique-nique dans les Calanques. Les réservations ouvrent bientôt !",
        },
        {
          title: "Atelier pâtisserie (brouillon)",
          slug: "atelier-patisserie",
          start_at: at(60, 15),
          price: 4500,
          category: "FOOD",
          status: "DRAFT",
          lieu: "À définir",
          nbr_place: 10,
          description: "Événement en préparation, invisible sur le site.",
        },
      ],
    });
    console.log("Événements d'exemple créés");
  }

  // Événements passés d'exemple, avec leurs photos (seulement s'il n'y en a aucun)
  if ((await prisma.event.count({ where: { status: "CLOSED" } })) === 0) {
    const past = [
      {
        title: "Pique-nique au Vallon des Auffes",
        slug: "pique-nique-vallon-des-auffes",
        start_at: at(-20, 12),
        end_at: at(-20, 16),
        price: 1000,
        category: "FOOD" as const,
        lieu: "Vallon des Auffes, Marseille",
        nbr_place: 25,
        description:
          "Un après-midi au soleil avec un pique-nique partagé, des jeux et beaucoup de rires. Merci à toutes d'être venues !",
      },
      {
        title: "Running solidaire sur la Corniche",
        slug: "running-solidaire-corniche",
        start_at: at(-45, 9),
        end_at: at(-45, 11),
        price: 500,
        category: "SOLIDAIRE" as const,
        lieu: "Corniche Kennedy, Marseille",
        nbr_place: 40,
        level: "Tous niveaux",
        description:
          "5 km en courant ou en marchant : toutes les inscriptions ont été reversées à une association marseillaise.",
      },
      {
        title: "Escapade à Porquerolles",
        slug: "escapade-porquerolles",
        start_at: at(-80, 8),
        end_at: at(-79, 19),
        price: 9500,
        category: "VOYAGE" as const,
        lieu: "Île de Porquerolles",
        nbr_place: 15,
        description: "Vélo, plages et coucher de soleil : un week-end entre filles inoubliable.",
      },
    ];
    let n = 0;
    for (const p of past) {
      const event = await prisma.event.create({ data: { ...p, status: "CLOSED" } });
      await prisma.galleryPhoto.createMany({
        data: [1, 2, 3].map((i) => ({
          url: `https://picsum.photos/seed/sudettes-${p.slug}-${i}/800/800`,
          category: p.category,
          id_event: event.id_event,
          position: 100 + n++,
        })),
      });
    }
    console.log("Événements passés d'exemple créés");
  }

  // Démo des places : un événement presque complet et un événement complet (créés une seule fois)
  const demos = [
    {
      slug: "soiree-karaoke",
      title: "Soirée karaoké",
      start_at: at(7, 20),
      end_at: at(7, 23),
      price: 1200,
      category: "FOOD" as const,
      lieu: "Le Panier, Marseille",
      nbr_place: 20,
      taken: 17, // il reste 3 places : "Dernières places !"
      description: "Micro, paillettes et tapas : une soirée pour chanter à tue-tête entre copines.",
    },
    {
      slug: "atelier-poterie",
      title: "Atelier poterie",
      start_at: at(14, 14),
      end_at: at(14, 17),
      price: 4000,
      category: "SPORT" as const,
      lieu: "Atelier de la Joliette, Marseille",
      nbr_place: 8,
      taken: 8, // complet : liste d'attente
      level: "Débutante",
      description: "Initiation au tour de potier dans un atelier lumineux. Chacune repart avec sa création.",
    },
  ];
  for (const { taken, ...demo } of demos) {
    if (await prisma.event.findUnique({ where: { slug: demo.slug } })) continue;
    const event = await prisma.event.create({ data: { ...demo, status: "OPEN" } });
    await prisma.reservation.create({
      data: {
        id_event: event.id_event,
        first_name: "Groupe",
        last_name: "Démo",
        email: "demo@example.com",
        quantity: taken,
        price: demo.price * taken,
        status: "PAID",
      },
    });
    console.log(`Événement de démo créé : ${demo.title}`);
  }

  // Photos d'exemple (seulement si la galerie est vide)
  if ((await prisma.galleryPhoto.count()) === 0) {
    const categories = ["SPORT", "FOOD", "SOLIDAIRE", "VOYAGE"] as const;
    await prisma.galleryPhoto.createMany({
      data: Array.from({ length: 8 }, (_, i) => ({
        url: `https://picsum.photos/seed/sudettes${i + 1}/800/800`,
        category: categories[i % 4],
        position: i,
      })),
    });
    console.log("Photos d'exemple créées");
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
