import { Router } from "express";
import multer from "multer";
import { mkdirSync } from "node:fs";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { requireAdmin } from "../lib/auth.js";
import { saveWebImage } from "../lib/images.js";

// Les images envoyées depuis l'admin sont rangées dans backend/uploads/ (jamais commit)
export const UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads");
mkdirSync(UPLOAD_DIR, { recursive: true });

const MAX_MB = 25; // les photos d'appareil / d'iPhone peuvent être lourdes : elles sont recompressées ensuite
const ACCEPTED = /\.(jpe?g|png|webp|gif|heic|heif)$/i;

// Une image du site : soit une adresse web (https://…), soit une image envoyée (/uploads/…)
export const imageRef = z.union([
  z.url({ protocol: /^https?$/ }),
  z.string().regex(/^\/uploads\/[a-f0-9]{32}\.(jpg|png|webp|gif)$/, "Image invalide"),
]);

// Supprime le fichier d'une image envoyée (ne fait rien pour une adresse web)
export async function deleteUpload(ref: string | null | undefined) {
  const match = ref?.match(/^\/uploads\/([a-f0-9]{32}\.(jpg|png|webp|gif))$/);
  if (match) await unlink(path.join(UPLOAD_DIR, match[1])).catch(() => {});
}

const upload = multer({
  storage: multer.memoryStorage(), // la photo est traitée en mémoire puis enregistrée en JPEG web
  limits: { fileSize: MAX_MB * 1024 * 1024, files: 20 },
  fileFilter: (_req, file, cb) => cb(null, file.mimetype.startsWith("image/") || ACCEPTED.test(file.originalname)),
});

export const uploadsRouter = Router();

// Admin : envoyer une ou plusieurs images (champ "images"), renvoie leurs adresses
uploadsRouter.post("/", requireAdmin, (req, res, next) => {
  upload.array("images", 20)(req, res, async (err: unknown) => {
    if (err instanceof multer.MulterError) {
      const msg = err.code === "LIMIT_FILE_SIZE" ? `Image trop lourde (${MAX_MB} Mo maximum)` : "Envoi impossible";
      return res.status(400).json({ error: msg });
    }
    if (err) return next(err);

    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (files.length === 0) return res.status(400).json({ error: "Aucune image valide (JPG, PNG, WebP, GIF ou HEIC)" });

    // sharp lit le vrai contenu : un fichier qui n'est pas une image est simplement refusé
    const urls: string[] = [];
    for (const f of files) {
      try {
        urls.push(`/uploads/${await saveWebImage(f.buffer, UPLOAD_DIR)}`);
      } catch {
        // pas une image lisible : ignorée
      }
    }
    if (urls.length === 0) return res.status(400).json({ error: "Ces fichiers ne sont pas de vraies images" });
    res.status(201).json({ urls });
  });
});
