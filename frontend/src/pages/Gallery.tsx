import { usePageTitle } from "../lib/usePageTitle";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { categoryInfo } from "../lib/api";
import type { Category, GalleryPhoto } from "../lib/api";
import { useApi } from "../lib/useApi";
import { CategoryFilter, ErrorBox, InlineHeart, Loader, PageHeader } from "../components/ui";
import { CategoryIcon, CloseIcon } from "../components/icons";

export default function Gallery() {
  usePageTitle("Galerie");
  const [category, setCategory] = useState<Category | null>(null);
  const [zoomed, setZoomed] = useState<GalleryPhoto | null>(null);
  const { data, error, loading, reload } = useApi<GalleryPhoto[]>(category ? `/gallery?category=${category}` : "/gallery");

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomed(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  return (
    <>
      <PageHeader title="Galerie" script="Nos plus beaux souvenirs">
        Retour en images sur nos événements, entre sourires, soleil et good vibes.
      </PageHeader>
      <section className="mx-auto max-w-6xl px-4">
        <div className="mb-8">
          <CategoryFilter value={category} onChange={setCategory} />
        </div>
        {loading && <Loader />}
        {error && <ErrorBox message={error} onRetry={reload} />}
        {data && data.length === 0 && !loading && (
          <p className="card mx-auto max-w-md p-8 text-center">
            Pas encore de photo ici <InlineHeart className="text-rose-dark" />
          </p>
        )}
        {data && data.length > 0 && !loading && (
          <div className="columns-2 gap-3 md:columns-3 lg:columns-4">
            {data.map((p) => (
              <button
                key={p.id_photo}
                type="button"
                onClick={() => setZoomed(p)}
                className="group relative mb-3 block w-full overflow-hidden rounded-2xl"
              >
                <img
                  src={p.url}
                  alt={p.event?.title ?? categoryInfo(p.category).label}
                  loading="lazy"
                  className="w-full transition duration-300 group-hover:scale-105"
                />
                <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-cream/90 px-2 py-0.5 text-xs font-semibold opacity-0 transition group-hover:opacity-100">
                  <CategoryIcon category={p.category} size={14} /> {p.event?.title ?? categoryInfo(p.category).label}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomed(null)}
        >
          <div className="max-h-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <img src={zoomed.url} alt="" className="max-h-[80vh] rounded-2xl" />
            <div className="mt-3 flex items-center justify-between gap-4 text-white">
              {zoomed.event ? (
                <Link to={`/evenements/${zoomed.event.slug}`} className="font-semibold underline">
                  {zoomed.event.title}
                </Link>
              ) : (
                <span>{categoryInfo(zoomed.category).label}</span>
              )}
              <button type="button" className="btn-secondary" onClick={() => setZoomed(null)}>
                <CloseIcon size={16} /> Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
