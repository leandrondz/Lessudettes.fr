import type { Request, Response } from "express";
import { verifyWebhook } from "../lib/stripe.js";
import { markReservationExpired, markReservationPaid } from "../lib/payments.js";

// Notifications envoyées par Stripe (paiement réussi, page de paiement expirée).
// Montée dans index.ts AVANT express.json() : la signature se vérifie sur le corps brut.
export async function stripeWebhook(req: Request, res: Response) {
  let event;
  try {
    event = verifyWebhook(req.body as Buffer, req.header("stripe-signature"));
  } catch (err) {
    console.error("Webhook Stripe refusé :", (err as Error).message);
    return res.status(400).json({ error: (err as Error).message });
  }

  const session = event.data.object;
  const id = Number(session.metadata?.id_reservation);
  if (Number.isInteger(id) && id > 0) {
    if (event.type === "checkout.session.completed" && session.payment_status === "paid") await markReservationPaid(id);
    if (event.type === "checkout.session.async_payment_succeeded") await markReservationPaid(id);
    if (event.type === "checkout.session.expired") await markReservationExpired(id);
  }
  res.json({ received: true });
}
