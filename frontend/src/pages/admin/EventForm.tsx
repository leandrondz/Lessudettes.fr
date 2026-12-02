import { useState } from "react";
import type { FormEvent } from "react";
import { api, CATEGORIES, STATUS_LABELS } from "../../lib/api";
import type { Category, EventStatus, SudEvent } from "../../lib/api";
import { CloseIcon } from "../../components/icons";
import ImagePicker from "./ImagePicker";

// Date ISO -> valeur d'un <input type="datetime-local"> (heure locale)
function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function EventForm({
  event,
  onClose,
  onSaved,
}: {
  event: SudEvent | null; // null = création
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    title: event?.title ?? "",
    slug: event?.slug ?? "",
    start_at: toLocalInput(event?.start_at),
    end_at: toLocalInput(event?.end_at),
    price: event ? String(event.price / 100) : "0",
    image: event?.image ?? "",
    status: (event?.status ?? "DRAFT") as EventStatus,
    category: (event?.category ?? "SPORT") as Category,
    description: event?.description ?? "",
    lieu: event?.lieu ?? "",
    nbr_place: String(event?.nbr_place ?? 20),
    level: event?.level ?? "",
    dress_code: event?.dress_code ?? "",
    programme: event?.programme ?? "",
    prestataires: event?.prestataires ?? "",
  });
  const [slugTouched, setSlugTouched] = useState(Boolean(event));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = {
      title: form.title.trim(),
      slug: form.slug,
      start_at: new Date(form.start_at).toISOString(),
      end_at: form.end_at ? new Date(form.end_at).toISOString() : null,
      price: Math.round(Number(form.price.replace(",", ".")) * 100),
      image: form.image.trim() || null,
      status: form.status,
      category: form.category,
      description: form.description.trim(),
      lieu: form.lieu.trim(),
      nbr_place: Number(form.nbr_place),
      level: form.level.trim() || null,
      dress_code: form.dress_code.trim() || null,
      programme: form.programme.trim() || null,
      prestataires: form.prestataires.trim() || null,
    };
    try {
      if (event) await api(`/events/${event.id_event}`, { method: "PUT", body });
      else await api("/events", { method: "POST", body });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const input = "field";
  const label = "text-sm font-semibold";

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true">
      <form onSubmit={submit} className="card my-8 w-full max-w-2xl p-6 md:p-8">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl">{event ? "Modifier l'événement" : "Nouvel événement"}</h2>
          <button type="button" onClick={onClose} className="rounded-full px-3 py-1 hover:bg-rose" aria-label="Fermer"><CloseIcon size={20} /></button>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <label className={`${label} md:col-span-2`}>
            Titre
            <input required className={input} value={form.title}
              onChange={(e) => { set("title", e.target.value); if (!slugTouched) set("slug", slugify(e.target.value)); }} />
          </label>
          <label className={`${label} md:col-span-2`}>
            Adresse de la page (slug)
            <input required pattern="[a-z0-9-]+" className={input} value={form.slug}
              onChange={(e) => { setSlugTouched(true); set("slug", e.target.value); }} />
            <span className="text-xs font-normal text-bordeaux/60">/evenements/{form.slug || "…"}</span>
          </label>
          <label className={label}>
            Catégorie
            <select className={input} value={form.category} onChange={(e) => set("category", e.target.value as Category)}>
              {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </label>
          <label className={label}>
            Statut
            <select className={input} value={form.status} onChange={(e) => set("status", e.target.value as EventStatus)}>
              {Object.entries(STATUS_LABELS)
                .filter(([v]) => v !== "CANCELLED" || form.status === "CANCELLED")
                .map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          <label className={label}>
            Début
            <input required type="datetime-local" className={input} value={form.start_at}
              onChange={(e) => set("start_at", e.target.value)} />
          </label>
          <label className={label}>
            Fin (facultatif)
            <input type="datetime-local" className={input} value={form.end_at}
              onChange={(e) => set("end_at", e.target.value)} />
          </label>
          <label className={label}>
            Prix par personne (€)
            <input required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" className={input} value={form.price}
              onChange={(e) => set("price", e.target.value)} />
          </label>
          <label className={label}>
            Nombre de places
            <input required type="number" min={1} className={input} value={form.nbr_place}
              onChange={(e) => set("nbr_place", e.target.value)} />
          </label>
          <label className={label}>
            Lieu
            <input required className={input} value={form.lieu} onChange={(e) => set("lieu", e.target.value)} />
          </label>
          <label className={label}>
            Niveau (facultatif)
            <input className={input} value={form.level} onChange={(e) => set("level", e.target.value)} />
          </label>
          <label className={label + " md:col-span-2"}>
            Dress code (facultatif)
            <input className={input} placeholder="Ex. : une touche de blanc et de rouge" value={form.dress_code}
              onChange={(e) => set("dress_code", e.target.value)} />
          </label>
          <label className={label}>
            Au programme (une activité par ligne)
            <textarea rows={4} className={input} placeholder={"Atelier créatif\nAtelier shooting photo"} value={form.programme}
              onChange={(e) => set("programme", e.target.value)} />
          </label>
          <label className={label}>
            Prestataires (un par ligne : Nom — rôle)
            <textarea rows={4} className={input} placeholder={"Cheese and Cheers — brunch\nGlaces Maboul — food truck"} value={form.prestataires}
              onChange={(e) => set("prestataires", e.target.value)} />
          </label>
          <div className={`${label} md:col-span-2`}>
            <p className="mb-1">Photo de l'événement (facultatif)</p>
            <ImagePicker value={form.image} onChange={(url) => set("image", url)} />
          </div>
          <label className={`${label} md:col-span-2`}>
            Description
            <textarea required rows={5} className={input} value={form.description}
              onChange={(e) => set("description", e.target.value)} />
          </label>
        </div>

        {error && <p className="alert-error mt-4">{error}</p>}

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="btn-secondary" onClick={onClose}>Annuler</button>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Enregistrement…" : "Enregistrer"}</button>
        </div>
      </form>
    </div>
  );
}
