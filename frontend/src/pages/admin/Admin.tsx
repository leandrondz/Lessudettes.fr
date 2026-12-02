import { usePageTitle } from "../../lib/usePageTitle";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  api,
  ApiError,
  CATEGORIES,
  categoryInfo,
  formatDate,
  formatPrice,
  RESERVATION_LABELS,
  STATUS_LABELS,
  uploadImages,
} from "../../lib/api";
import type { Admin as AdminUser, CancelSummary, Category, ContactMessage, GalleryPhoto, Reservation, ReservationStatus, SudEvent, WaitlistEntry } from "../../lib/api";
import { useApi } from "../../lib/useApi";
import { ErrorBox, InlineHeart, Loader } from "../../components/ui";
import { CalendarIcon, CameraIcon, ClockIcon, CategoryIcon, CloseIcon, ImageIcon, MailIcon, TicketIcon } from "../../components/icons";
import EventForm from "./EventForm";

const input = "field";

function Login({ onLogin }: { onLogin: (u: AdminUser) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      onLogin(await api<AdminUser>("/auth/login", { method: "POST", body: { email, password } }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mx-auto max-w-md px-4 py-20">
      <form onSubmit={submit} className="card flex flex-col gap-4 p-8">
        <div className="text-center">
          <p className="font-script text-2xl text-rose-dark">Espace admin</p>
          <h1 className="text-3xl">Connexion</h1>
        </div>
        <label className="text-sm font-semibold">
          Email
          <input required type="email" autoComplete="username" className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="text-sm font-semibold">
          Mot de passe
          <input required type="password" autoComplete="current-password" className={input} value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="alert-error">{error}</p>}
        <button type="submit" className="btn-primary justify-center" disabled={sending}>
          {sending ? "Connexion…" : "Se connecter"}
        </button>
      </form>
    </section>
  );
}

// ---------- Onglet Événements ----------
function EventsTab() {
  const { data, error, loading, reload } = useApi<SudEvent[]>("/events/admin/all");
  const [editing, setEditing] = useState<SudEvent | null | "new">(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<number | null>(null);

  // Annuler un événement : chaque personne inscrite est prévenue, les paiements en ligne sont remboursés
  const cancel = async (e: SudEvent) => {
    const resas = e._count?.reservations ?? 0;
    const attente = e._count?.waitlist ?? 0;
    if (
      !confirm(
        `Annuler « ${e.title} » ?\n\n` +
          `• Les réservations ferment et l'événement est marqué « Annulé ».\n` +
          `• Les personnes inscrites (${resas} réservation${resas > 1 ? "s" : ""}, ${attente} en liste d'attente) reçoivent un email.\n` +
          `• Les paiements en ligne (Stripe) sont remboursés automatiquement.\n\n` +
          `Cette action est définitive.`,
      )
    )
      return;
    const message = prompt("Un mot pour les participantes, ajouté à l'email ? (facultatif, ex. la raison de l'annulation)", "");
    if (message === null) return;
    setActionError(null);
    setCancelling(e.id_event);
    try {
      const s = await api<CancelSummary>(`/events/${e.id_event}/cancel`, { method: "POST", body: { message } });
      const parts = [`« ${e.title} » est annulé. ${s.notified} personne${s.notified > 1 ? "s" : ""} prévenue${s.notified > 1 ? "s" : ""} par email.`];
      if (s.refunded) parts.push(`${s.refunded} remboursement${s.refunded > 1 ? "s" : ""} Stripe effectué${s.refunded > 1 ? "s" : ""}.`);
      if (s.toRefund.length)
        parts.push(
          `À rembourser vous-même : ${s.toRefund.map((t) => `${t.name} (${formatPrice(t.amount)})`).join(", ")}. Passez ensuite leur réservation en « Remboursée ».`,
        );
      if (s.emailErrors) parts.push(`${s.emailErrors} email${s.emailErrors > 1 ? "s" : ""} n'${s.emailErrors > 1 ? "ont" : "a"} pas pu partir (vérifiez le SMTP).`);
      setNotice(parts.join(" "));
      reload();
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setCancelling(null);
    }
  };

  const remove = async (e: SudEvent) => {
    if (!confirm(`Supprimer « ${e.title} » ?`)) return;
    setActionError(null);
    try {
      await api(`/events/${e.id_event}`, { method: "DELETE" });
      reload();
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-2xl">Événements</h2>
        <button type="button" className="btn-primary" onClick={() => setEditing("new")}>+ Événement</button>
      </div>
      {actionError && <p className="alert-error mb-4">{actionError}</p>}
      {notice && <Notice text={notice} onClose={() => setNotice(null)} />}
      {loading && !data && <Loader />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && data.length === 0 && <p className="card p-6 text-center">Aucun événement. Créez le premier !</p>}
      {data && data.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-rose text-xs uppercase">
              <tr>
                <th className="p-3">Événement</th>
                <th className="p-3">Date</th>
                <th className="p-3">Prix</th>
                <th className="p-3">Statut</th>
                <th className="p-3">Places restantes</th>
                <th className="p-3">Résas</th>
                <th className="p-3">Attente</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.id_event} className="border-b border-rose/50 last:border-0">
                  <td className="p-3">
                    <p className="flex items-center gap-1.5 font-semibold"><CategoryIcon category={e.category} size={16} className="shrink-0 text-rose-dark" /> {e.title}</p>
                    <p className="text-xs text-bordeaux/60">{e.lieu}</p>
                  </td>
                  <td className="whitespace-nowrap p-3">{new Date(e.start_at).toLocaleDateString("fr-FR")}</td>
                  <td className="whitespace-nowrap p-3">{formatPrice(e.price)}</td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${e.status === "CANCELLED" ? "bg-danger/15 text-danger" : "bg-rose-light"}`}>{STATUS_LABELS[e.status]}</span>
                  </td>
                  <td className="whitespace-nowrap p-3">
                    <span className={(e.remaining ?? 0) <= 0 ? "font-semibold text-urgent" : ""}>
                      {Math.max(e.remaining ?? 0, 0)} / {e.nbr_place}
                    </span>
                  </td>
                  <td className="p-3">{e._count?.reservations ?? 0}</td>
                  <td className="p-3">{e._count?.waitlist ?? 0}</td>
                  <td className="whitespace-nowrap p-3 text-right">
                    {e.status !== "DRAFT" && (
                      <Link to={`/evenements/${e.slug}`} className="mr-3 font-semibold hover:underline">Voir</Link>
                    )}
                    <button type="button" className="mr-3 font-semibold hover:underline" onClick={() => setEditing(e)}>Modifier</button>
                    {(e.status === "OPEN" || e.status === "UPCOMING") && (
                      <button type="button" className="mr-3 font-semibold text-danger hover:underline disabled:opacity-50" disabled={cancelling !== null} onClick={() => cancel(e)}>
                        {cancelling === e.id_event ? "Annulation…" : "Annuler"}
                      </button>
                    )}
                    <button type="button" className="font-semibold text-danger hover:underline" onClick={() => remove(e)}>Supprimer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <EventForm
          event={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
    </div>
  );
}

// ---------- Onglet Réservations ----------
function ReservationsTab() {
  const { data, error, loading, reload } = useApi<Reservation[]>("/reservations");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  // Passer en "Payée" ou "Annulée" envoie automatiquement un email à la personne
  const setStatus = async (r: Reservation, status: ReservationStatus) => {
    if (status === "REFUNDED") {
      if (r.status !== "PAID") return alert("Seule une réservation payée peut être remboursée.");
      if (!confirm(`Rembourser ${formatPrice(r.price)} à ${r.first_name} ${r.last_name} ?\n\nSi elle a payé en ligne, le remboursement est fait automatiquement sur sa carte. Sinon, remboursez-la vous-même (virement, espèces…) : le statut sera simplement enregistré. Un email la prévient.`)) return;
    }
    if (status === "CANCELLED") {
      const msg = r.status === "PAID"
        ? `Annuler la réservation de ${r.first_name} ${r.last_name} SANS la rembourser ?\n\nPour la rembourser, choisissez plutôt « Remboursée ». Un email la prévient.`
        : `Annuler la réservation de ${r.first_name} ${r.last_name} ? Un email la prévient.`;
      if (!confirm(msg)) return;
    }
    setBusy(r.id_reservation);
    try {
      const updated = await api<Reservation>(`/reservations/${r.id_reservation}`, { method: "PATCH", body: { status } });
      setNotice(
        updated.email_sent
          ? `Statut mis à jour, email envoyé à ${r.email}.`
          : status === "PENDING"
            ? "Statut mis à jour."
            : "Statut mis à jour, mais l'email n'a pas pu partir (vérifiez la configuration SMTP).",
      );
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(null);
    }
    reload();
  };

  const remove = async (r: Reservation) => {
    if (!confirm(`Supprimer définitivement la réservation de ${r.first_name} ${r.last_name} ? Cette action est irréversible.`)) return;
    setBusy(r.id_reservation);
    try {
      await api(`/reservations/${r.id_reservation}`, { method: "DELETE" });
      setNotice("Réservation supprimée.");
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(null);
    }
    reload();
  };

  return (
    <div>
      <h2 className="mb-4 text-2xl">Réservations</h2>
      {notice && <Notice text={notice} onClose={() => setNotice(null)} />}
      {loading && !data && <Loader />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && data.length === 0 && <p className="card p-6 text-center">Aucune réservation pour l'instant.</p>}
      {data && data.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-rose text-xs uppercase">
              <tr>
                <th className="p-3">Personne</th>
                <th className="p-3">Événement</th>
                <th className="p-3">Places</th>
                <th className="p-3">Montant</th>
                <th className="p-3">Date</th>
                <th className="p-3">Statut</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id_reservation} className="border-b border-rose/50 last:border-0">
                  <td className="p-3">
                    <p className="font-semibold">{r.first_name} {r.last_name}</p>
                    <a href={`mailto:${r.email}`} className="text-xs text-bordeaux/60 hover:underline">{r.email}</a>
                  </td>
                  <td className="p-3">{r.event?.title}</td>
                  <td className="p-3">{r.quantity}</td>
                  <td className="whitespace-nowrap p-3">{formatPrice(r.price)}</td>
                  <td className="whitespace-nowrap p-3">{new Date(r.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</td>
                  <td className="p-3">
                    <select
                      aria-label="Statut de la réservation"
                      className="rounded-full border border-rose bg-field px-2 py-1 text-xs font-semibold"
                      value={r.status}
                      disabled={busy === r.id_reservation}
                      onChange={(e) => setStatus(r, e.target.value as ReservationStatus)}
                    >
                      {Object.entries(RESERVATION_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </td>
                  <td className="whitespace-nowrap p-3 text-right">
                    {(r.status === "CANCELLED" || r.status === "REFUNDED") && (
                      <button type="button" className="text-xs font-semibold text-danger hover:underline disabled:opacity-50"
                        disabled={busy === r.id_reservation} onClick={() => remove(r)}>
                        Supprimer
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-bordeaux/60">
        Avec le paiement en ligne Stripe, les réservations passent toutes seules en « Payée » après le paiement. Pour un
        paiement sur place ou par virement, passez-la en « Payée » à la main : la personne reçoit un email de
        confirmation. « Annulée » lui envoie un email d'annulation. Une réservation « En attente » non payée libère ses
        places au bout d'environ 30 minutes.
      </p>
    </div>
  );
}

// ---------- Onglet Galerie ----------
function GalleryTab() {
  const photos = useApi<GalleryPhoto[]>("/gallery");
  const events = useApi<SudEvent[]>("/events/admin/all");
  const [form, setForm] = useState({ url: "", category: "SPORT" as Category, id_event: "" });
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // Quand on choisit un événement, la catégorie suit automatiquement
  const chooseEvent = (id: string) => {
    const ev = events.data?.find((x) => String(x.id_event) === id);
    setForm({ ...form, id_event: id, category: ev?.category ?? form.category });
  };

  const save = (url: string) =>
    api("/gallery", {
      method: "POST",
      body: { url, category: form.category, id_event: form.id_event ? Number(form.id_event) : null },
    });

  // Ajout par adresse web
  const add = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await save(form.url);
      setForm({ ...form, url: "" });
      photos.reload();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  // Ajout de vraies photos depuis l'ordinateur / le téléphone (plusieurs d'un coup)
  const uploadFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setSending(true);
    setError(null);
    try {
      const urls = await uploadImages(files);
      for (const url of urls) await save(url);
      if (urls.length < files.length) setError(`${files.length - urls.length} fichier(s) ignoré(s) : ce ne sont pas des images valides.`);
      photos.reload();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const remove = async (p: GalleryPhoto) => {
    if (!confirm("Supprimer cette photo ?")) return;
    await api(`/gallery/${p.id_photo}`, { method: "DELETE" }).catch((e: Error) => alert(e.message));
    photos.reload();
  };

  return (
    <div>
      <h2 className="mb-4 text-2xl">Galerie</h2>
      <div className="card mb-6 flex flex-col gap-4 p-5">
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-sm font-semibold">
            Événement (facultatif)
            <select className={input} value={form.id_event} onChange={(e) => chooseEvent(e.target.value)}>
              <option value="">Aucun</option>
              {events.data?.map((ev) => <option key={ev.id_event} value={ev.id_event}>{ev.title}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">
            Catégorie
            <select className={input} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>
              {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </label>
        </div>

        <input ref={fileInput} type="file" multiple accept="image/*,.heic,.heif" className="hidden"
          onChange={(e) => uploadFiles(e.target.files)} />
        <button type="button" disabled={sending} onClick={() => fileInput.current?.click()}
          className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-rose-dark bg-field p-6 text-center transition hover:bg-rose-light">
          <ImageIcon size={32} className="text-rose-dark" />
          <span className="font-semibold">{sending ? "Envoi des photos…" : "Envoyer des photos depuis l'ordinateur ou le téléphone"}</span>
          <span className="text-xs text-bordeaux/60">Plusieurs photos d'un coup possible · JPG, PNG, HEIC (iPhone)… · 25 Mo max par photo, réduites automatiquement</span>
        </button>

        <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="flex-1 text-sm font-semibold">
            Ou ajouter par adresse web
            <input required type="url" placeholder="https://…" className={input} value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })} />
          </label>
          <button type="submit" className="btn-secondary justify-center">Ajouter</button>
        </form>
        {error && <p className="alert-error">{error}</p>}
      </div>
      {photos.loading && !photos.data && <Loader />}
      {photos.error && <ErrorBox message={photos.error} onRetry={photos.reload} />}
      {photos.data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {photos.data.map((p) => (
            <div key={p.id_photo} className="card overflow-hidden">
              <img src={p.url} alt="" className="aspect-square w-full object-cover" loading="lazy" />
              <div className="flex items-center justify-between p-2 text-xs">
                <span className="flex items-center gap-1"><CategoryIcon category={p.category} size={14} className="shrink-0" /> {p.event?.title ?? categoryInfo(p.category).label}</span>
                <button type="button" className="font-semibold text-danger hover:underline" onClick={() => remove(p)}>Suppr.</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- Onglet Liste d'attente ----------
function WaitlistTab() {
  const { data, error, loading, reload } = useApi<WaitlistEntry[]>("/waitlist");

  const remove = async (w: WaitlistEntry) => {
    if (!confirm(`Retirer ${w.first_name} ${w.last_name} de la liste d'attente ?`)) return;
    await api(`/waitlist/${w.id_waitlist}`, { method: "DELETE" }).catch((e: Error) => alert(e.message));
    reload();
  };

  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  // Envoie l'email "Une place s'est libérée, réservez vite"
  const notify = async (w: WaitlistEntry) => {
    if (w.notified_at && !confirm(`${w.first_name} a déjà été prévenue. Renvoyer l'email ?`)) return;
    setBusy(w.id_waitlist);
    try {
      await api(`/waitlist/${w.id_waitlist}/notify`, { method: "POST" });
      setNotice(`Email « Une place s'est libérée » envoyé à ${w.email}.`);
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(null);
    }
    reload();
  };

  // Regroupe les inscriptions par événement, dans l'ordre d'arrivée
  const groups = new Map<string, WaitlistEntry[]>();
  for (const w of data ?? []) {
    const key = w.event?.title ?? "Événement";
    groups.set(key, [...(groups.get(key) ?? []), w]);
  }

  return (
    <div>
      <h2 className="mb-1 text-2xl">Liste d'attente</h2>
      <p className="mb-4 text-sm text-bordeaux/70">
        Les personnes inscrites quand un événement est complet. Si des places se libèrent, cliquez sur « Prévenir » dans
        l'ordre : elles reçoivent un email avec un lien pour réserver.
      </p>
      {notice && <Notice text={notice} onClose={() => setNotice(null)} />}
      {loading && !data && <Loader />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && data.length === 0 && <p className="card p-6 text-center">Personne en liste d'attente pour l'instant.</p>}
      <div className="flex flex-col gap-6">
        {[...groups].map(([title, entries]) => (
          <div key={title} className="card overflow-x-auto">
            <h3 className="border-b border-rose p-4 text-lg">
              {title} <span className="text-sm font-normal text-bordeaux/60">· {entries.length} en attente</span>
            </h3>
            <table className="w-full text-left text-sm">
              <tbody>
                {entries.map((w, i) => (
                  <tr key={w.id_waitlist} className="border-b border-rose/50 last:border-0">
                    <td className="w-12 p-3 font-display text-lg font-extrabold text-rose-dark">{i + 1}</td>
                    <td className="p-3">
                      <p className="font-semibold">{w.first_name} {w.last_name}</p>
                      <a href={`mailto:${w.email}`} className="text-xs text-bordeaux/60 hover:underline">{w.email}</a>
                    </td>
                    <td className="p-3">{w.quantity} place{w.quantity > 1 ? "s" : ""}</td>
                    <td className="whitespace-nowrap p-3">
                      {new Date(w.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
                    </td>
                    <td className="whitespace-nowrap p-3 text-right">
                      {w.notified_at && (
                        <span className="mr-3 text-xs text-bordeaux/60">
                          Prévenue le {new Date(w.notified_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
                        </span>
                      )}
                      <button type="button" disabled={busy === w.id_waitlist} onClick={() => notify(w)}
                        className="btn-secondary mr-3 !px-3 !py-1 !text-xs">
                        <MailIcon size={14} /> {busy === w.id_waitlist ? "Envoi…" : w.notified_at ? "Renvoyer" : "Prévenir"}
                      </button>
                      <button type="button" className="font-semibold text-danger hover:underline" onClick={() => remove(w)}>
                        Retirer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}

// Bandeau de confirmation (email envoyé…)
function Notice({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-rose p-3 text-sm font-semibold" role="status">
      <span className="flex items-center gap-2"><MailIcon size={16} /> {text}</span>
      <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-full p-1 hover:bg-rose-light">
        <CloseIcon size={14} />
      </button>
    </div>
  );
}

// Réponse par email à un message de contact
function ReplyBox({ message, onSent }: { message: ContactMessage; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (message.reply && !open) {
    return (
      <div className="mt-4 rounded-xl bg-rose-light p-4 text-sm">
        <p className="flex items-center gap-2 text-xs font-semibold text-bordeaux/70">
          <MailIcon size={14} /> Réponse envoyée le{" "}
          {new Date(message.replied_at!).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
        </p>
        <p className="mt-2 whitespace-pre-line">{message.reply}</p>
        <button type="button" className="mt-2 text-xs font-semibold underline" onClick={() => setOpen(true)}>
          Envoyer une autre réponse
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" className="btn-primary mt-4 !px-4 !py-1.5 !text-xs" onClick={() => setOpen(true)}>
        <MailIcon size={14} /> Répondre par email
      </button>
    );
  }

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      await api(`/contact/${message.id_message}/reply`, { method: "POST", body: { reply: text } });
      setOpen(false);
      setText("");
      onSent();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={send} className="mt-4 flex flex-col gap-2">
      <label className="text-sm font-semibold">
        Votre réponse à {message.name}
        <textarea required minLength={2} rows={4} className="field" value={text} onChange={(e) => setText(e.target.value)}
          placeholder="Bonjour, merci pour votre message…" />
      </label>
      {error && <p className="alert-error">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className="btn-primary !px-4 !py-1.5 !text-xs" disabled={sending}>
          {sending ? "Envoi…" : "Envoyer la réponse"}
        </button>
        <button type="button" className="btn-secondary !px-4 !py-1.5 !text-xs" onClick={() => setOpen(false)}>Annuler</button>
      </div>
    </form>
  );
}

// ---------- Onglet Messages ----------
function MessagesTab() {
  const { data, error, loading, reload } = useApi<ContactMessage[]>("/contact");

  const toggle = async (m: ContactMessage) => {
    await api(`/contact/${m.id_message}`, { method: "PATCH", body: { read: !m.read } }).catch((e: Error) => alert(e.message));
    reload();
  };

  return (
    <div>
      <h2 className="mb-4 text-2xl">Messages</h2>
      {loading && !data && <Loader />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && data.length === 0 && <p className="card p-6 text-center">Aucun message reçu.</p>}
      <div className="flex flex-col gap-3">
        {data?.map((m) => (
          <div key={m.id_message} className={`card p-5 ${m.read ? "opacity-70" : "ring-2 ring-rose-dark"}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="flex items-center gap-2 font-semibold">{!m.read && <span className="h-2 w-2 rounded-full bg-rose-dark" aria-label="Non lu" />}{m.name}</p>
                <a href={`mailto:${m.email}`} className="text-sm text-bordeaux/70 hover:underline">{m.email}</a>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-block first-letter:uppercase">{formatDate(m.created_at)}</span>
                <button type="button" className="btn-secondary !px-3 !py-1 !text-xs" onClick={() => toggle(m)}>
                  {m.read ? "Marquer non lu" : "Marquer lu"}
                </button>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm">{m.message}</p>
            <ReplyBox message={m} onSent={reload} />
          </div>
        ))}
      </div>
    </div>
  );
}

const TABS = [
  { id: "events", label: "Événements", Icon: CalendarIcon, Component: EventsTab },
  { id: "reservations", label: "Réservations", Icon: TicketIcon, Component: ReservationsTab },
  { id: "gallery", label: "Galerie", Icon: CameraIcon, Component: GalleryTab },
  { id: "waitlist", label: "Liste d'attente", Icon: ClockIcon, Component: WaitlistTab },
  { id: "messages", label: "Messages", Icon: MailIcon, Component: MessagesTab },
] as const;

export default function Admin() {
  usePageTitle("Administration");
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("events");

  useEffect(() => {
    api<AdminUser>("/auth/me")
      .then(setUser)
      .catch((e) => { if (!(e instanceof ApiError) || e.status !== 401) console.error(e); })
      .finally(() => setChecking(false));
  }, []);

  const logout = async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
  };

  if (checking) return <Loader />;
  if (!user) return <Login onLogin={setUser} />;

  const Current = TABS.find((t) => t.id === tab)!.Component;

  return (
    <section className="mx-auto max-w-6xl px-4 pt-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-script text-2xl text-rose-dark">Bonjour {user.name ?? user.email} <InlineHeart /></p>
          <h1 className="text-4xl">Espace admin</h1>
        </div>
        <button type="button" className="btn-secondary" onClick={logout}>Se déconnecter</button>
      </div>
      <div className="my-8 flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === t.id ? "bg-bordeaux text-on-bordeaux" : "bg-cream hover:bg-rose"
            }`}
          >
            <t.Icon size={18} /> {t.label}
          </button>
        ))}
      </div>
      <Current />
    </section>
  );
}
