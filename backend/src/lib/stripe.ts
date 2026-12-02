// Paiement en ligne avec Stripe Checkout, via l'API REST de Stripe (pas besoin du SDK).
// Clés dans backend/.env : STRIPE_SECRET_KEY (sk_test_… / sk_live_…) et STRIPE_WEBHOOK_SECRET (whsec_…).
// Sans STRIPE_SECRET_KEY, le site fonctionne comme avant : l'équipe valide les paiements à la main dans l'admin.
import { createHmac, timingSafeEqual } from "node:crypto";

const API = "https://api.stripe.com/v1";

// Durée de vie de la page de paiement Stripe (30 min minimum imposé par Stripe)
export const CHECKOUT_MINUTES = 31;

// Moyens de paiement proposés sur la page Stripe (STRIPE_PAYMENT_METHODS dans backend/.env, séparés par des virgules).
// Par défaut : carte bancaire seulement. Apple Pay et Google Pay sont inclus automatiquement avec la carte.
// Autres valeurs possibles : paypal, klarna, link… (à activer aussi dans le tableau de bord Stripe)
export function paymentMethods() {
  const list = (process.env.STRIPE_PAYMENT_METHODS ?? "card").split(",").map((m) => m.trim()).filter(Boolean);
  return list.length ? list : ["card"];
}

export function stripeEnabled() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export type CheckoutSession = {
  id: string;
  url: string | null;
  status: "open" | "complete" | "expired";
  payment_status: "paid" | "unpaid" | "no_payment_required";
  payment_intent: string | null;
  metadata: Record<string, string>;
};

// Stripe attend des paramètres "form-urlencoded" avec des clés imbriquées : line_items[0][quantity]=2
function encode(params: Record<string, unknown>, prefix = "", out = new URLSearchParams()) {
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const name = prefix ? `${prefix}[${key}]` : key;
    if (typeof value === "object") encode(value as Record<string, unknown>, name, out);
    else out.append(name, String(value));
  }
  return out;
}

async function stripe<T>(path: string, params?: Record<string, unknown>, method = params ? "POST" : "GET"): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params ? encode(params) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Stripe ${res.status} : ${data?.error?.message ?? "erreur inconnue"}`);
  return data as T;
}

type CheckoutInput = {
  cancelQuery?: string; // ajouté au lien "retour" de la page Stripe (ex. "&r=12&t=…")
  reservation: { id_reservation: number; email: string; quantity: number };
  event: { title: string; slug: string; price: number; lieu: string; start_at: Date };
};

export async function createCheckoutSession({ reservation, event, cancelQuery = "" }: CheckoutInput) {
  const site = process.env.FRONTEND_URL ?? "http://localhost:5173";
  const page = `${site}/evenements/${event.slug}`;
  const when = event.start_at.toLocaleString("fr-FR", {
    weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris",
  });
  const metadata = { id_reservation: String(reservation.id_reservation) };

  const params = (methods: Record<string, string[]>) => ({
    mode: "payment",
    locale: "fr",
    ...methods,
    customer_email: reservation.email,
    client_reference_id: String(reservation.id_reservation),
    metadata,
    payment_intent_data: { metadata },
    line_items: [
      {
        quantity: reservation.quantity,
        price_data: {
          currency: "eur",
          unit_amount: event.price,
          product_data: { name: event.title, description: `${when} · ${event.lieu}` },
        },
      },
    ],
    expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_MINUTES * 60,
    success_url: `${page}?paiement=ok&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${page}?paiement=annule${cancelQuery}`,
  });
  const create = (methods: Record<string, string[]>) => stripe<CheckoutSession>("/checkout/sessions", params(methods));

  const methods = paymentMethods();
  try {
    // API Stripe récente (2026-09-30 et après) : allowed_payment_method_types
    return await create({ allowed_payment_method_types: methods });
  } catch (err) {
    const msg = (err as Error).message;
    // Compte Stripe sur une version plus ancienne de l'API : ancien nom du paramètre
    if (/allowed_payment_method_types/.test(msg)) {
      try {
        return await create({ payment_method_types: methods });
      } catch (err2) {
        if (methods.join() === "card") throw err2;
        console.warn(`Moyens de paiement refusés par Stripe (${methods.join(", ")}) : carte seule.`, (err2 as Error).message);
        return create({ payment_method_types: ["card"] });
      }
    }
    // Un moyen de paiement non activé sur le compte (ex. PayPal) : on retombe sur la carte seule
    if (methods.join() === "card") throw err;
    console.warn(`Moyens de paiement refusés par Stripe (${methods.join(", ")}) : carte seule.`, msg);
    return create({ allowed_payment_method_types: ["card"] });
  }
}

export function getCheckoutSession(id: string) {
  return stripe<CheckoutSession>(`/checkout/sessions/${encodeURIComponent(id)}`);
}

// Ferme une page de paiement encore ouverte (plus aucun paiement possible dessus)
export async function expireCheckoutSession(id: string) {
  const session = await getCheckoutSession(id);
  if (session.status === "open") await stripe(`/checkout/sessions/${encodeURIComponent(id)}/expire`, {});
}

// Rembourse intégralement le paiement fait sur une page de paiement Stripe
export async function refundCheckoutSession(id: string) {
  const session = await getCheckoutSession(id);
  if (!session.payment_intent) throw new Error("Aucun paiement Stripe à rembourser pour cette réservation");
  return stripe<{ id: string; status: string }>("/refunds", {
    payment_intent: session.payment_intent,
    reason: "requested_by_customer",
    metadata: session.metadata,
  });
}

// Vérifie qu'une notification (webhook) vient bien de Stripe : signature HMAC-SHA256 de "timestamp.corps"
export function verifyWebhook(rawBody: Buffer, header: string | undefined, toleranceSec = 300) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("STRIPE_WEBHOOK_SECRET manquant dans backend/.env");
  if (!header) throw new Error("Signature Stripe absente");

  const parts = header.split(",").map((p) => p.split("=") as [string, string]);
  const timestamp = parts.find(([k]) => k === "t")?.[1];
  const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => Buffer.from(v, "hex"));
  if (!timestamp || signatures.length === 0) throw new Error("Signature Stripe invalide");
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > toleranceSec) throw new Error("Notification Stripe trop ancienne");

  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody.toString("utf8")}`).digest();
  const valid = signatures.some((s) => s.length === expected.length && timingSafeEqual(s, expected));
  if (!valid) throw new Error("Signature Stripe invalide");

  return JSON.parse(rawBody.toString("utf8")) as { type: string; data: { object: CheckoutSession } };
}
