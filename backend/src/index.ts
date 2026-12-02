import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { eventsRouter } from "./routes/events.js";
import { reservationsRouter } from "./routes/reservations.js";
import { galleryRouter } from "./routes/gallery.js";
import { contactRouter } from "./routes/contact.js";
import { authRouter } from "./routes/auth.js";
import { waitlistRouter } from "./routes/waitlist.js";
import { startAutoClose } from "./lib/autoClose.js";
import { UPLOAD_DIR, uploadsRouter } from "./routes/uploads.js";
import { stripeWebhook } from "./routes/stripe.js";
import { stripeEnabled } from "./lib/stripe.js";
import { checkProductionSecrets } from "./lib/auth.js";

// En production, refuse de démarrer avec un secret de session faible ou d'exemple
checkProductionSecrets();

const app = express();
// Derrière un proxy (hébergeur, Nginx…), récupère la vraie IP du visiteur pour le limiteur
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
const PORT = Number(process.env.API_PORT ?? 3000);

// Middlewares
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
// Webhook Stripe : corps brut (nécessaire pour vérifier la signature), donc avant express.json()
app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), stripeWebhook);
app.use(express.json());
app.use(cookieParser());

// Routes
app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/events", eventsRouter);
app.use("/api/reservations", reservationsRouter);
app.use("/api/gallery", galleryRouter);
app.use("/api/contact", contactRouter);
app.use("/api/auth", authRouter);
app.use("/api/waitlist", waitlistRouter);
app.use("/api/uploads", uploadsRouter);

// Images envoyées depuis l'admin
app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "7d", index: false }));

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Route introuvable" });
});

// Si une route plante, on renvoie une erreur propre au lieu de faire planter le serveur
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Erreur serveur" });
});

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`API Sudettes sur http://localhost:${PORT}`);
  console.log(stripeEnabled() ? "Paiement en ligne Stripe : activé" : "Paiement en ligne Stripe : désactivé (pas de STRIPE_SECRET_KEY)");
  // Les événements dont la date est passée passent tout seuls en "Terminé"
  startAutoClose();
});
