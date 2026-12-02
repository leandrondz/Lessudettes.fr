// Appels à l'API + types partagés + petits utilitaires d'affichage

export type Category = "SPORT" | "FOOD" | "SOLIDAIRE" | "VOYAGE" | "LIFESTYLE";
export type EventStatus = "DRAFT" | "UPCOMING" | "OPEN" | "CLOSED" | "CANCELLED";
export type ReservationStatus = "PENDING" | "PAID" | "CANCELLED" | "REFUNDED";
// available = beaucoup de places · few = dernières places · full = complet
export type Availability = "available" | "few" | "full";

export type SudEvent = {
  id_event: number;
  title: string;
  slug: string;
  start_at: string;
  end_at: string | null;
  price: number; // centimes
  image: string | null;
  status: EventStatus;
  category: Category;
  description: string;
  lieu: string;
  nbr_place: number;
  level: string | null;
  dress_code: string | null;
  programme: string | null; // une activité par ligne
  prestataires: string | null; // un prestataire par ligne : "Nom — rôle"
  created_at: string;
  remaining?: number; // absent quand il reste peu de places (on ne montre pas le chiffre)
  availability?: Availability;
  max_quantity?: number;
  past?: boolean;
  _count?: { reservations?: number; photos?: number; waitlist?: number };
};

export type Reservation = {
  id_reservation: number;
  id_event: number;
  first_name: string;
  last_name: string;
  email: string;
  quantity: number;
  price: number;
  status: ReservationStatus;
  created_at: string;
  email_sent?: boolean;
  checkout_url?: string; // page de paiement Stripe (si le paiement en ligne est activé)
  event?: { title: string; slug: string };
};

// Résultat d'un paiement Stripe, au retour sur le site
export type CheckoutResult = Pick<Reservation, "first_name" | "quantity" | "price" | "status"> & {
  event: { title: string; slug: string };
};

export type WaitlistEntry = {
  id_waitlist: number;
  id_event: number;
  first_name: string;
  last_name: string;
  email: string;
  quantity: number;
  notified_at: string | null;
  created_at: string;
  position?: number;
  event?: { title: string; slug: string };
};

export type GalleryPhoto = {
  id_photo: number;
  id_event: number | null;
  url: string;
  category: Category;
  position: number;
  event?: { title: string; slug: string } | null;
};

export type ContactMessage = {
  id_message: number;
  name: string;
  email: string;
  message: string;
  read: boolean;
  reply: string | null;
  replied_at: string | null;
  created_at: string;
};

export type Admin = { id_user: number; email: string; name: string | null };

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Transforme une erreur renvoyée par l'API (texte ou erreurs Zod) en message lisible
function errorMessage(body: unknown, status: number) {
  const err = (body as { error?: unknown } | null)?.error;
  if (typeof err === "string") return err;
  if (err && typeof err === "object") {
    const { formErrors = [], fieldErrors = {} } = err as {
      formErrors?: string[];
      fieldErrors?: Record<string, string[]>;
    };
    const fields = Object.entries(fieldErrors).map(([field, msgs]) => `${field} : ${msgs.join(", ")}`);
    const all = [...formErrors, ...fields];
    if (all.length) return all.join(" · ");
  }
  return status >= 500 ? "Erreur serveur, réessayez plus tard" : "Une erreur est survenue";
}

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: options.method ?? "GET",
      credentials: "include",
      headers: options.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Impossible de joindre le serveur");
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, errorMessage(body, res.status));
  return body as T;
}

// Envoi d'images depuis l'admin : renvoie les adresses (/uploads/…) des images enregistrées
export async function uploadImages(files: FileList | File[]): Promise<string[]> {
  const form = new FormData();
  for (const f of Array.from(files)) form.append("images", f);
  let res: Response;
  try {
    res = await fetch("/api/uploads", { method: "POST", credentials: "include", body: form });
  } catch {
    throw new ApiError(0, "Impossible de joindre le serveur");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, errorMessage(body, res.status));
  return (body as { urls: string[] }).urls;
}

// Affichage

// Les icônes de catégorie sont dans components/icons.tsx (CategoryIcon)
export const CATEGORIES: { value: Category; label: string; className: string }[] = [
  { value: "SPORT", label: "Sport & bien-être", className: "bg-[#FDE2C8] text-[#8A3B0B]" },
  { value: "FOOD", label: "Food", className: "bg-[#FFE9A8] text-[#7A5600]" },
  { value: "SOLIDAIRE", label: "Solidaire", className: "bg-[#D6EFD8] text-[#235C2A]" },
  { value: "VOYAGE", label: "Voyage", className: "bg-[#D4E6F7] text-[#1F4A73]" },
  { value: "LIFESTYLE", label: "Lifestyle & beauté", className: "bg-[#FAD4E8] text-[#8A1450]" },
];

export const categoryInfo = (c: Category) => CATEGORIES.find((x) => x.value === c)!;

export const STATUS_LABELS: Record<EventStatus, string> = {
  DRAFT: "Brouillon",
  UPCOMING: "À venir",
  OPEN: "Réservable",
  CLOSED: "Terminé",
  CANCELLED: "Annulé",
};

export const RESERVATION_LABELS: Record<ReservationStatus, string> = {
  PENDING: "En attente",
  PAID: "Payée",
  CANCELLED: "Annulée",
  REFUNDED: "Remboursée",
};

// Résultat de l'annulation d'un événement (admin)
export type CancelSummary = {
  notified: number;
  refunded: number;
  toRefund: { name: string; email: string; amount: number }[];
  emailErrors: number;
};

export const INSTAGRAM_URL = "https://www.instagram.com/lessudettesevents/";

export function formatPrice(cents: number) {
  if (cents === 0) return "Gratuit";
  return (cents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}

export function formatDate(iso: string, withTime = true) {
  return new Date(iso).toLocaleString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(withTime && { hour: "2-digit", minute: "2-digit" }),
  });
}

// "Mercredi 9 décembre, 20:00 – 23:00" si même jour, sinon "Samedi 5 juillet, 10:00 au dimanche 6 juillet, 18:00"
export function formatDateRange(startIso: string, endIso?: string | null) {
  const start = new Date(startIso);
  const day = (d: Date) => d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const time = (d: Date) => d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (!endIso) return `${day(start)}, ${time(start)}`;
  const end = new Date(endIso);
  if (start.toDateString() === end.toDateString()) return `${day(start)}, ${time(start)} – ${time(end)}`;
  return `${day(start)}, ${time(start)} au ${day(end)}, ${time(end)}`;
}

export function formatShortDate(iso: string) {
  const d = new Date(iso);
  return {
    day: d.toLocaleDateString("fr-FR", { day: "2-digit" }),
    month: d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""),
  };
}
