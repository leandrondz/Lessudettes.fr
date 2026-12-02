import { usePageTitle } from "../lib/usePageTitle";
import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api, formatDateRange, formatPrice } from "../lib/api";
import type { CheckoutResult, GalleryPhoto, Reservation, SudEvent, WaitlistEntry } from "../lib/api";
import { useApi } from "../lib/useApi";
import { CategoryBadge, ErrorBox, EventImage, Loader, PlacesBadge } from "../components/ui";
import {
  ArrowLeftIcon,
  CalendarIcon,
  ClockIcon,
  EuroIcon,
  HandshakeIcon,
  HangerIcon,
  HeartIcon,
  HistoryIcon,
  ListIcon,
  LoveLetterIcon,
  PinIcon,
  SparkleIcon,
  TicketIcon,
} from "../components/icons";

function ReservationForm({ event, onDone }: { event: SudEvent; onDone: () => void }) {
  // Complet : le même formulaire sert à s'inscrire sur la liste d'attente
  const waitlist = event.availability === "full";
  const maxQuantity = waitlist ? 10 : (event.max_quantity ?? 0);
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", quantity: 1 });
  const [accepted, setAccepted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Reservation | null>(null);
  const [waiting, setWaiting] = useState<WaitlistEntry | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const body = { ...form, id_event: event.id_event };
      if (waitlist) {
        setWaiting(await api<WaitlistEntry>("/waitlist", { method: "POST", body }));
      } else {
        const reservation = await api<Reservation>("/reservations", { method: "POST", body });
        // Paiement en ligne : direction la page de paiement sécurisée Stripe
        if (reservation.checkout_url) {
          window.location.assign(reservation.checkout_url);
          return;
        }
        setDone(reservation);
        onDone();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <div className="flex flex-col items-center text-center">
        <LoveLetterIcon size={48} className="text-rose-dark" />
        <h3 className="mt-2 text-2xl">Merci {done.first_name} !</h3>
        {done.status === "PAID" ? (
          <p className="mt-2 text-sm text-bordeaux/80">
            Votre inscription ({done.quantity} place{done.quantity > 1 ? "s" : ""}) est confirmée. Un email de
            confirmation vous a été envoyé.
          </p>
        ) : (
          <>
            <p className="mt-2 text-sm text-bordeaux/80">
              Votre réservation de {done.quantity} place{done.quantity > 1 ? "s" : ""} ({formatPrice(done.price)}) est
              enregistrée.
            </p>
            <p className="mt-3 rounded-xl bg-rose-light p-3 text-xs">
              L'équipe vous recontacte par email pour finaliser le paiement.
            </p>
          </>
        )}
      </div>
    );
  }

  if (waiting) {
    return (
      <div className="flex flex-col items-center text-center">
        <ClockIcon size={48} className="text-rose-dark" />
        <h3 className="mt-2 text-2xl">C'est noté, {waiting.first_name} !</h3>
        <p className="mt-2 text-sm text-bordeaux/80">
          Vous êtes <strong>n°{waiting.position}</strong> sur la liste d'attente. Si des places se libèrent, l'équipe vous
          prévient par email en priorité.
        </p>
      </div>
    );
  }

  if (event.status === "CANCELLED") {
    return (
      <div className="text-center">
        <p className="font-semibold">Cet événement est annulé.</p>
        <p className="mt-2 text-sm text-bordeaux/80">
          Les personnes inscrites ont été prévenues par email.{" "}
          <Link to="/evenements" className="underline">Voir nos autres événements</Link>
        </p>
      </div>
    );
  }

  if (event.past) {
    return (
      <p className="flex items-center justify-center gap-2 text-center font-semibold">
        <HistoryIcon size={20} /> Cet événement est terminé.
      </p>
    );
  }

  if (event.status !== "OPEN") {
    return (
      <p className="flex items-center justify-center gap-2 text-center font-semibold">
        {event.status === "UPCOMING" ? (
          <>
            <SparkleIcon size={20} /> Les réservations ouvrent bientôt
          </>
        ) : (
          "Les réservations sont fermées."
        )}
      </p>
    );
  }

  const total = event.price * form.quantity;

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      {waitlist ? (
        <div>
          <h3 className="text-2xl">Complet !</h3>
          <p className="mt-1 text-sm text-bordeaux/80">
            Toutes les places sont parties. Inscrivez-vous sur la liste d'attente : on vous prévient en premier si une
            place se libère.
          </p>
        </div>
      ) : (
        <h3 className="text-2xl">Réserver</h3>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm font-semibold">
          Prénom
          <input required className="field" value={form.first_name} autoComplete="given-name"
            onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
        </label>
        <label className="text-sm font-semibold">
          Nom
          <input required className="field" value={form.last_name} autoComplete="family-name"
            onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
        </label>
      </div>
      <label className="text-sm font-semibold">
        Email
        <input required type="email" className="field" value={form.email} autoComplete="email"
          onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </label>
      <label className="text-sm font-semibold">
        Nombre de places
        <select className="field" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}>
          {Array.from({ length: maxQuantity }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </label>
      <label className="flex items-start gap-2 text-xs text-bordeaux/80">
        <input required type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-bordeaux"
          checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
        <span>
          {waitlist ? (
            <>J'ai lu la </>
          ) : (
            <>
              J'accepte les{" "}
              <Link to="/conditions-generales" target="_blank" className="underline">conditions générales</Link> et j'ai lu la{" "}
            </>
          )}
          <Link to="/confidentialite" target="_blank" className="underline">politique de confidentialité</Link>.
        </span>
      </label>
      {error && <p className="alert-error">{error}</p>}
      <button type="submit" className="btn-primary mt-2 justify-center" disabled={sending}>
        {sending
          ? waitlist ? "Envoi…" : "Un instant…"
          : waitlist
            ? "Rejoindre la liste d'attente"
            : event.availability === "few"
              ? `Réserver maintenant · ${formatPrice(total)}`
              : `Réserver · ${formatPrice(total)}`}
      </button>
    </form>
  );
}

// Bandeau affiché au retour de la page de paiement Stripe (?paiement=ok ou ?paiement=annule)
function PaymentBanner({ onPaid }: { onPaid: () => void }) {
  const [params, setParams] = useSearchParams();
  const paiement = params.get("paiement");
  const sessionId = params.get("session_id");
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Paiement annulé sur Stripe : on libère tout de suite les places bloquées
  const abandonId = params.get("r");
  const abandonToken = params.get("t");
  useEffect(() => {
    if (paiement !== "annule" || !abandonId || !abandonToken) return;
    api(`/reservations/${encodeURIComponent(abandonId)}/abandon`, { method: "POST", body: { token: abandonToken } })
      .then(() => onPaid())
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paiement, abandonId, abandonToken]);

  useEffect(() => {
    if (paiement !== "ok" || !sessionId) return;
    api<CheckoutResult>(`/reservations/checkout/${encodeURIComponent(sessionId)}`)
      .then((r) => {
        setResult(r);
        if (r.status === "PAID") onPaid();
      })
      .catch((err) => setError((err as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paiement, sessionId]);

  if (!paiement) return null;
  const close = () => setParams({}, { replace: true });

  let content;
  if (paiement === "annule") {
    content = (
      <>
        <strong>Paiement annulé.</strong> Rien n'a été débité et les places ont été libérées. Vous pouvez réserver à
        nouveau ci-dessous.
      </>
    );
  } else if (error) {
    content = <>Nous n'avons pas pu vérifier votre paiement ({error}). Si vous avez été débitée, contactez-nous.</>;
  } else if (!result) {
    content = <>Vérification de votre paiement…</>;
  } else if (result.status === "PAID") {
    content = (
      <>
        <strong>Merci {result.first_name}, c'est confirmé !</strong> Votre paiement de {formatPrice(result.price)} pour{" "}
        {result.quantity} place{result.quantity > 1 ? "s" : ""} est bien reçu. Un email de confirmation vous a été envoyé.
      </>
    );
  } else {
    content = <>Votre paiement est en cours de validation. Vous recevrez un email dès qu'il sera confirmé.</>;
  }

  return (
    <div
      role="status"
      className={`mt-6 flex items-start gap-3 rounded-2xl p-4 text-sm ${
        result?.status === "PAID" ? "bg-rose text-bordeaux" : "bg-cream text-bordeaux"
      }`}
    >
      {result?.status === "PAID" ? <LoveLetterIcon size={22} className="shrink-0" /> : <TicketIcon size={22} className="shrink-0" />}
      <p className="flex-1">{content}</p>
      <button type="button" onClick={close} className="text-xs font-semibold underline">
        Fermer
      </button>
    </div>
  );
}

function InfoRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 text-rose-dark">{icon}</span>
      <p>
        <span className="font-semibold">{label} :</span> {children}
      </p>
    </div>
  );
}

// Une ligne = un élément (les lignes vides sont ignorées)
const lines = (s: string | null) => (s ?? "").split("\n").map((l) => l.trim()).filter(Boolean);

// Programme, prestataires et dress code (remplis depuis l'admin)
function EventExtras({ event }: { event: SudEvent }) {
  const programme = lines(event.programme);
  const prestataires = lines(event.prestataires).map((l) => {
    const [name, ...role] = l.split(/\s+[—–-]\s+/);
    return { name, role: role.join(" — ") };
  });
  if (!programme.length && !prestataires.length && !event.dress_code) return null;

  return (
    <div className="mt-8 grid gap-4 md:grid-cols-2">
      {programme.length > 0 && (
        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-xl">
            <ListIcon size={22} className="text-rose-dark" /> Au programme
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {programme.map((p) => (
              <li key={p} className="flex gap-2">
                <HeartIcon filled size={14} className="mt-1 shrink-0 text-rose-dark" /> {p}
              </li>
            ))}
          </ul>
        </section>
      )}
      {prestataires.length > 0 && (
        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-xl">
            <HandshakeIcon size={22} className="text-rose-dark" /> Nos prestataires
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {prestataires.map((p) => (
              <li key={p.name + p.role}>
                <span className="font-semibold">{p.name}</span>
                {p.role && <span className="text-bordeaux/70"> · {p.role}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {event.dress_code && (
        <section className="card flex items-center gap-4 p-6 md:col-span-2">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-rose text-bordeaux">
            <HangerIcon size={24} />
          </span>
          <div>
            <h2 className="text-xl">Dress code</h2>
            <p className="text-bordeaux/80">{event.dress_code}</p>
          </div>
        </section>
      )}
    </div>
  );
}

// Photos liées à l'événement (affichées pour les événements passés)
function EventPhotos({ event }: { event: SudEvent }) {
  const { data } = useApi<GalleryPhoto[]>(`/gallery?event=${event.id_event}`);
  if (!data || data.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="text-2xl">En images</h2>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        {data.map((p) => (
          <img key={p.id_photo} src={p.url} alt={event.title} loading="lazy" className="aspect-square w-full rounded-2xl object-cover" />
        ))}
      </div>
    </section>
  );
}

export default function EventDetail() {
  const { slug } = useParams();
  const { data: event, error, loading, reload } = useApi<SudEvent>(`/events/${slug}`);
  usePageTitle(event?.title ?? (error ? "Événement introuvable" : null));

  if (loading && !event) return <Loader />;
  if (error || !event) {
    return (
      <div className="px-4 py-20">
        <ErrorBox message={error ?? "Événement introuvable"} />
        <p className="mt-6 text-center">
          <Link to="/evenements" className="btn-secondary">
            <ArrowLeftIcon size={16} /> Tous les événements
          </Link>
        </p>
      </div>
    );
  }

  const open = event.status === "OPEN" && !event.past;
  const back = event.past ? "/evenements?periode=passes" : "/evenements";

  return (
    <article className="mx-auto max-w-6xl px-4 pt-10">
      <Link to={back} className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline">
        <ArrowLeftIcon size={16} /> {event.past ? "Événements passés" : "Tous les événements"}
      </Link>
      <PaymentBanner onPaid={reload} />
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <EventImage event={event} className="aspect-[16/9] w-full rounded-3xl" />
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <CategoryBadge category={event.category} />
            {open && <PlacesBadge event={event} size="md" />}
            {event.past && event.status !== "CANCELLED" && (
              <span className="rounded-full bg-bordeaux px-3 py-1 text-xs font-semibold text-on-bordeaux">Terminé</span>
            )}
            {event.status === "CANCELLED" && (
              <span className="rounded-full bg-danger px-3 py-1 text-xs font-semibold text-white">Annulé</span>
            )}
            {event.level && <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold">{event.level}</span>}
          </div>
          <h1 className="mt-4 text-4xl md:text-5xl">{event.title}</h1>
          <p className="mt-6 whitespace-pre-line text-lg leading-relaxed text-bordeaux/85">{event.description}</p>
          <EventExtras event={event} />
          {event.past && <EventPhotos event={event} />}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card flex flex-col gap-3 p-6 text-sm">
            <InfoRow icon={<CalendarIcon size={18} />} label="Quand">
              <span className="inline-block first-letter:uppercase">{formatDateRange(event.start_at, event.end_at)}</span>
            </InfoRow>
            <InfoRow icon={<PinIcon size={18} />} label="Où">{event.lieu}</InfoRow>
            {!event.past && (
              <InfoRow icon={<EuroIcon size={18} />} label="Prix">{formatPrice(event.price)} / personne</InfoRow>
            )}
            {event.dress_code && <InfoRow icon={<HangerIcon size={18} />} label="Dress code">{event.dress_code}</InfoRow>}
            {event.status === "OPEN" && !event.past && (
              <InfoRow icon={<TicketIcon size={18} />} label="Places">
                {event.availability === "available" && `${event.remaining} disponibles sur ${event.nbr_place}`}
                {event.availability === "few" && <strong className="text-urgent">Il n'en reste presque plus</strong>}
                {event.availability === "full" && "Complet"}
              </InfoRow>
            )}
          </div>
          {open && event.availability === "few" && (
            <div className="rounded-2xl bg-urgent p-5 text-on-bordeaux shadow-lg">
              <p className="flex items-center gap-2 font-display text-xl font-extrabold">
                <span className="relative flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-on-bordeaux opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-on-bordeaux" />
                </span>
                Dernières places !
              </p>
              <p className="mt-1 text-sm">
                Cet événement est presque complet. Les places partent très vite : réservez maintenant pour ne pas le
                rater.
              </p>
            </div>
          )}
          <div className={`card p-6 ${open && event.availability === "few" ? "ring-2 ring-urgent" : ""}`}>
            <ReservationForm event={event} onDone={reload} />
          </div>
        </aside>
      </div>
    </article>
  );
}
