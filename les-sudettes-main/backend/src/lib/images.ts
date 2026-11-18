// Préparation des photos pour le web (utilisé par l'admin et par le script d'import).
// - convertit les photos HEIC d'iPhone en JPEG
// - remet la photo dans le bon sens (rotation EXIF)
// - redimensionne (2000 px max) et compresse
// - supprime toutes les métadonnées, y compris la position GPS
import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import heicConvert from "heic-convert";

const MAX_SIDE = 2000;

export function isHeic(buf: Buffer) {
  // Fichiers HEIC/HEIF : "ftyp" + marque heic/heix/mif1/msf1… à l'octet 4
  const brand = buf.subarray(8, 12).toString();
  return buf.subarray(4, 8).toString() === "ftyp" && ["heic", "heix", "hevc", "heim", "heis", "mif1", "msf1"].includes(brand);
}

// Date de prise de vue (EXIF), lue directement dans le fichier : sert à trier les photos par événement
export function takenAt(buf: Buffer): Date | null {
  const m = buf.subarray(0, 256 * 1024).toString("latin1").match(/(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
  if (!m) return null;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

// Transforme n'importe quelle photo acceptée en JPEG web, et l'enregistre dans le dossier donné.
// Renvoie le nom du fichier créé (aléatoire). Lance une erreur si ce n'est pas une image.
export async function saveWebImage(input: Buffer, dir: string) {
  let buf = input;
  if (isHeic(buf)) {
    buf = Buffer.from(await heicConvert({ buffer: buf, format: "JPEG", quality: 0.92 }));
  }
  const out = await sharp(buf, { failOn: "error" })
    .rotate() // applique l'orientation EXIF avant de supprimer les métadonnées
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer(); // sharp ne recopie aucune métadonnée par défaut (pas d'EXIF, pas de GPS)

  const name = `${randomBytes(16).toString("hex")}.jpg`;
  await writeFile(path.join(dir, name), out);
  return name;
}
