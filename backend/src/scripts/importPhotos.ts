// Importe un dossier de photos dans la galerie.
//
//   npm run photos:import -- "C:\chemin\vers\dossier"                    -> galerie, sans événement
//   npm run photos:import -- "C:\chemin\vers\dossier" --event garden-party -> photos liées à un événement
//   npm run photos:import -- "C:\chemin\vers\dossier" --category FOOD     -> catégorie (si pas d'événement)
//   npm run photos:import -- "C:\chemin\vers\dossier" --dry               -> affiche juste la liste et les dates
//
// Les photos sont converties (HEIC -> JPEG), réduites, et nettoyées de leurs métadonnées (GPS compris).
// Une même photo n'est jamais importée deux fois (empreinte gardée dans uploads/.imported.json).
import "dotenv/config";
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "../lib/prisma.js";
import { saveWebImage, takenAt } from "../lib/images.js";
import { UPLOAD_DIR } from "../routes/uploads.js";

const CATEGORIES = ["SPORT", "FOOD", "SOLIDAIRE", "VOYAGE", "LIFESTYLE"] as const;
type Category = (typeof CATEGORIES)[number];
const ACCEPTED = /\.(jpe?g|png|webp|gif|heic|heif)$/i;

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const dir = args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
const dry = args.includes("--dry");
const slug = flag("event");
const categoryArg = flag("category")?.toUpperCase();

async function main() {
  if (!dir) throw new Error('Indiquez le dossier : npm run photos:import -- "C:\\chemin\\vers\\dossier"');
  if (categoryArg && !CATEGORIES.includes(categoryArg as Category)) {
    throw new Error(`Catégorie inconnue : ${categoryArg} (${CATEGORIES.join(", ")})`);
  }

  const event = slug ? await prisma.event.findUnique({ where: { slug } }) : null;
  if (slug && !event) throw new Error(`Aucun événement avec le slug « ${slug} »`);
  const category: Category = event?.category ?? (categoryArg as Category | undefined) ?? "SOLIDAIRE";

  const files = (await readdir(dir)).filter((f) => ACCEPTED.test(f)).sort();
  if (files.length === 0) throw new Error("Aucune photo trouvée dans ce dossier");

  const manifestPath = path.join(UPLOAD_DIR, ".imported.json");
  const manifest: Record<string, string> = JSON.parse(await readFile(manifestPath, "utf8").catch(() => "{}"));
  let position = (await prisma.galleryPhoto.aggregate({ _max: { position: true } }))._max.position ?? 0;
  let added = 0;

  for (const file of files) {
    const buf = await readFile(path.join(dir, file));
    const date = takenAt(buf)?.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) ?? "date inconnue";
    const hash = createHash("sha256").update(buf).digest("hex");

    if (dry) {
      console.log(`${file.padEnd(16)} ${date}${manifest[hash] ? "  (déjà importée)" : ""}`);
      continue;
    }
    if (manifest[hash]) {
      console.log(`${file} : déjà importée, ignorée`);
      continue;
    }
    try {
      const name = await saveWebImage(buf, UPLOAD_DIR);
      const url = `/uploads/${name}`;
      await prisma.galleryPhoto.create({
        data: { url, category, id_event: event?.id_event ?? null, position: ++position },
      });
      manifest[hash] = url;
      await writeFile(manifestPath, JSON.stringify(manifest, null, 1));
      added++;
      console.log(`${file} -> ${url}  (prise le ${date})`);
    } catch (err) {
      console.error(`${file} : impossible à importer (${(err as Error).message})`);
    }
  }
  if (!dry) console.log(`\n${added} photo(s) ajoutée(s) à la galerie${event ? ` pour « ${event.title} »` : ""}.`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
