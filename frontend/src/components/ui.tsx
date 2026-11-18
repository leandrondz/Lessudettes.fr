import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CATEGORIES, categoryInfo, formatPrice, formatShortDate, STATUS_LABELS } from "../lib/api";
import type { Category, SudEvent } from "../lib/api";
import { ArrowRightIcon, CameraIcon, CategoryIcon, ClockIcon, HeartIcon, PinIcon, TicketIcon } from "./icons";

// Petit cœur à placer dans un texte (remplace le "♡")
export function InlineHeart({ className = "" }: { className?: string }) {
  return <HeartIcon filled size="0.75em" className={`inline-block align-[-0.05em] ${className}`} />;
}

// Disponibilité d'un événement : nombre de places, "Dernières places !" (sans chiffre) ou "Complet"
export function PlacesBadge({ event, size = "sm" }: { event: SudEvent; size?: "sm" | "md" }) {
  if (event.status !== "OPEN" || !event.availability) return null;
  const text = size === "md" ? "text-sm" : "text-xs";

  if (event.availability === "few") {
    return (
      <span className={`inline-flex items-center gap-2 rounded-full bg-urgent px-3 py-1 font-bold text-on-bordeaux ${text}`}>
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-on-bordeaux opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-on-bordeaux" />
        </span>
        Dernières places !
      </span>
    );
  }
  if (event.availability === "full") {
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full bg-bordeaux px-3 py-1 font-semibold text-on-bordeaux ${text}`}>
        <ClockIcon size={14} /> Complet · liste d'attente
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-rose px-3 py-1 font-semibold text-bordeaux ${text}`}>
      <TicketIcon size={14} /> {event.remaining} places disponibles
    </span>
  );
}

export function CategoryBadge({ category }: { category: Category }) {
  const c = categoryInfo(category);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${c.className}`}>
      <CategoryIcon category={category} size={14} /> {c.label}
    </span>
  );
}

// Image de l'événement, ou un visuel de remplacement avec l'icône de la catégorie
export function EventImage({ event, className = "" }: { event: SudEvent; className?: string }) {
  if (event.image) {
    return <img src={event.image} alt={event.title} className={`object-cover ${className}`} loading="lazy" />;
  }
  return (
    <div className={`flex items-center justify-center bg-gradient-to-br from-rose to-rose-dark text-bordeaux ${className}`} aria-hidden>
      <CategoryIcon category={event.category} size={72} strokeWidth={1.25} />
    </div>
  );
}

export function EventCard({ event, past = false }: { event: SudEvent; past?: boolean }) {
  const date = formatShortDate(event.start_at);
  return (
    <Link
      to={`/evenements/${event.slug}`}
      className="card group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative">
        <EventImage event={event} className={`aspect-[4/3] w-full ${past ? "opacity-80 grayscale-[40%]" : ""}`} />
        <div className="absolute left-3 top-3 rounded-2xl bg-cream px-3 py-1.5 text-center leading-tight shadow">
          <p className="font-display text-xl font-extrabold">{date.day}</p>
          <p className="text-xs font-semibold uppercase">{date.month}</p>
          {past && <p className="text-[10px] font-semibold">{new Date(event.start_at).getFullYear()}</p>}
        </div>
        {(past || event.status === "UPCOMING") && (
          <span className="absolute right-3 top-3 rounded-full bg-bordeaux px-3 py-1 text-xs font-semibold text-on-bordeaux">
            {past ? "Terminé" : "Bientôt"}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap gap-2">
          <CategoryBadge category={event.category} />
          {!past && <PlacesBadge event={event} />}
        </div>
        <h3 className="text-xl group-hover:underline">{event.title}</h3>
        <p className="flex items-center gap-1.5 text-sm text-bordeaux/70">
          <PinIcon size={16} /> {event.lieu}
        </p>
        <div className="mt-auto flex items-center justify-between pt-2">
          {past ? (
            <span className="flex items-center gap-1.5 text-sm text-bordeaux/70">
              <CameraIcon size={16} /> {event._count?.photos ?? 0} photo{(event._count?.photos ?? 0) > 1 ? "s" : ""}
            </span>
          ) : (
            <span className="font-display text-lg font-extrabold">{formatPrice(event.price)}</span>
          )}
          <span className="flex items-center gap-1 text-sm font-semibold text-rose-dark">
            {past
              ? "Revivre"
              : event.status !== "OPEN"
                ? STATUS_LABELS[event.status]
                : event.availability === "full"
                  ? "Liste d'attente"
                  : event.availability === "few"
                    ? "Vite, réserver"
                    : "Réserver"}
            <ArrowRightIcon size={16} />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function CategoryFilter({ value, onChange }: { value: Category | null; onChange: (c: Category | null) => void }) {
  const pill = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${
      active ? "bg-bordeaux text-on-bordeaux" : "bg-cream text-bordeaux hover:bg-rose"
    }`;
  return (
    <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Filtrer par catégorie">
      <button type="button" className={pill(value === null)} onClick={() => onChange(null)} aria-pressed={value === null}>
        Tout
      </button>
      {CATEGORIES.map((c) => (
        <button
          key={c.value}
          type="button"
          className={pill(value === c.value)}
          onClick={() => onChange(c.value)}
          aria-pressed={value === c.value}
        >
          <CategoryIcon category={c.value} size={16} /> {c.label}
        </button>
      ))}
    </div>
  );
}

export function Loader() {
  return (
    <div className="flex justify-center py-16" role="status">
      <span className="h-8 w-8 animate-spin rounded-full border-4 border-rose border-t-bordeaux" />
      <span className="sr-only">Chargement…</span>
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card mx-auto max-w-md p-6 text-center">
      <p className="font-semibold">Oups ! {message}</p>
      {onRetry && (
        <button type="button" className="btn-secondary mt-4" onClick={onRetry}>
          Réessayer
        </button>
      )}
    </div>
  );
}

export function PageHeader({ title, script, children }: { title: string; script?: string; children?: ReactNode }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-8 pt-14 text-center">
      {script && <p className="font-script text-3xl text-rose-dark">{script}</p>}
      <h1 className="text-4xl md:text-5xl">{title}</h1>
      {children && <div className="mx-auto mt-4 max-w-2xl text-bordeaux/80">{children}</div>}
    </section>
  );
}
