import { prisma } from "./prisma.js";
import { CHECKOUT_MINUTES, stripeEnabled } from "./stripe.js";

// Une réservation PENDING bloque les places le temps de payer :
// avec Stripe, un peu plus longtemps que la page de paiement (pour qu'une place payée soit toujours libre)
export const holdMinutes = () => (stripeEnabled() ? CHECKOUT_MINUTES + 4 : 15);

type Db = Pick<typeof prisma, "reservation">;

export async function remainingPlaces(id_event: number, nbr_place: number, db: Db = prisma) {
  const holdLimit = new Date(Date.now() - holdMinutes() * 60_000);
  const taken = await db.reservation.aggregate({
    _sum: { quantity: true },
    where: {
      id_event,
      OR: [{ status: "PAID" }, { status: "PENDING", created_at: { gt: holdLimit } }],
    },
  });
  return nbr_place - (taken._sum.quantity ?? 0);
}

// available = plein de places · few = dernières places · full = complet (liste d'attente)
export type Availability = "available" | "few" | "full";

// "Peu de places" = 20 % des places ou moins (au minimum 3 places)
export function availability(remaining: number, nbr_place: number): Availability {
  if (remaining <= 0) return "full";
  if (remaining <= Math.max(3, Math.ceil(nbr_place * 0.2))) return "few";
  return "available";
}

// Ce qu'on envoie au public. Le nombre exact n'est donné que s'il reste beaucoup de places :
// quand il en reste peu, on affiche seulement "Dernières places" pour créer l'urgence.
export const FEW_MAX_QUANTITY = 4;

export async function publicPlaces(event: { id_event: number; nbr_place: number }) {
  const remaining = await remainingPlaces(event.id_event, event.nbr_place);
  const status = availability(remaining, event.nbr_place);
  return {
    availability: status,
    remaining: status === "available" ? remaining : undefined,
    // nombre max de places réservables en une fois (sans révéler le stock quand il est bas)
    max_quantity: status === "available" ? Math.min(remaining, 10) : status === "few" ? FEW_MAX_QUANTITY : 0,
  };
}
