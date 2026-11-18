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

const app = express();
const PORT = Number(process.env.API_PORT ?? 3000);

// Middlewares
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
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
  // Les événements dont la date est passée passent tout seuls en "Terminé"
  startAutoClose();
});
