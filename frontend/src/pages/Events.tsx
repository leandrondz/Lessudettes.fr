import { usePageTitle } from "../lib/usePageTitle";
import { useSearchParams } from "react-router-dom";
import { CATEGORIES } from "../lib/api";
import type { Category, SudEvent } from "../lib/api";
import { useApi } from "../lib/useApi";
import { CategoryFilter, ErrorBox, EventCard, InlineHeart, Loader, PageHeader } from "../components/ui";
import { CalendarIcon, HistoryIcon } from "../components/icons";

export default function Events() {
  usePageTitle("Événements");
  const [params, setParams] = useSearchParams();
  const raw = params.get("categorie");
  const category = CATEGORIES.some((c) => c.value === raw) ? (raw as Category) : null;
  const past = params.get("periode") === "passes";

  const query = new URLSearchParams();
  if (past) query.set("when", "past");
  if (category) query.set("category", category);
  const { data, error, loading, reload } = useApi<SudEvent[]>(`/events${query.size ? `?${query}` : ""}`);

  const update = (next: { past?: boolean; category?: Category | null }) => {
    const p = new URLSearchParams();
    const isPast = next.past ?? past;
    const cat = next.category === undefined ? category : next.category;
    if (isPast) p.set("periode", "passes");
    if (cat) p.set("categorie", cat);
    setParams(p, { replace: true });
  };

  const tab = (active: boolean) =>
    `flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
      active ? "bg-bordeaux text-on-bordeaux shadow" : "text-bordeaux hover:bg-rose"
    }`;

  return (
    <>
      <PageHeader title={past ? "Événements passés" : "Nos événements"} script={past ? "Souvenirs, souvenirs" : "On se retrouve ?"}>
        {past
          ? "Retour sur les moments qu'on a partagés ensemble, avec les photos de chaque événement."
          : "Sport, food, sorties solidaires et voyages : trouvez le moment qui vous ressemble."}
      </PageHeader>
      <section className="mx-auto max-w-6xl px-4">
        <div className="mb-6 flex justify-center">
          <div className="inline-flex gap-1 rounded-full bg-cream p-1" role="tablist" aria-label="Période">
            <button type="button" role="tab" aria-selected={!past} className={tab(!past)} onClick={() => update({ past: false })}>
              <CalendarIcon size={18} /> À venir
            </button>
            <button type="button" role="tab" aria-selected={past} className={tab(past)} onClick={() => update({ past: true })}>
              <HistoryIcon size={18} /> Passés
            </button>
          </div>
        </div>
        <div className="mb-8">
          <CategoryFilter value={category} onChange={(c) => update({ category: c })} />
        </div>
        {loading && <Loader />}
        {error && <ErrorBox message={error} onRetry={reload} />}
        {data && data.length === 0 && !loading && (
          <p className="card mx-auto max-w-md p-8 text-center">
            {past ? "Aucun événement passé dans cette catégorie." : "Aucun événement dans cette catégorie pour le moment."}{" "}
            Revenez vite <InlineHeart className="text-rose-dark" />
          </p>
        )}
        {data && data.length > 0 && !loading && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((e) => (
              <EventCard key={e.id_event} event={e} past={past} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
