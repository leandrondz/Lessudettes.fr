import { usePageTitle } from "../lib/usePageTitle";
import { Link } from "react-router-dom";
import { CATEGORIES } from "../lib/api";
import type { GalleryPhoto, SudEvent } from "../lib/api";
import { useApi } from "../lib/useApi";
import { EventCard, InlineHeart, Loader } from "../components/ui";
import { CategoryIcon, HeartIcon, LeafIcon, LogoMark, SolidaireIcon } from "../components/icons";

const VALUES = [
  { Icon: HeartIcon, title: "Entre filles", text: "Une communauté bienveillante pour se rencontrer, partager et créer des souvenirs." },
  { Icon: LeafIcon, title: "Bien-être", text: "Sport, sorties et moments pour prendre soin de soi, au soleil de Marseille." },
  { Icon: SolidaireIcon, title: "Solidaire", text: "Des actions concrètes avec les associations locales, parce que c'est ensemble qu'on avance." },
];

export default function Home() {
  usePageTitle(null);
  const events = useApi<SudEvent[]>("/events");
  const past = useApi<SudEvent[]>("/events?when=past");
  const photos = useApi<GalleryPhoto[]>("/gallery");

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pb-20 pt-16 text-center md:pt-24">
          <LogoMark size={88} />
          <p className="mt-4 font-script text-3xl text-rose-dark md:text-4xl">
            Good vibes <InlineHeart />
          </p>
          <h1 className="mt-2 text-6xl leading-none md:text-8xl">les sudettes</h1>
          <p className="mt-6 max-w-xl text-lg text-bordeaux/80">
            Des événements lifestyle, bien-être et solidaires à Marseille. Une équipe, des idées, et plein de moments à
            partager.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/evenements" className="btn-primary">
              Découvrir nos événements
            </Link>
            <Link to="/a-propos" className="btn-secondary">
              Qui sommes-nous ?
            </Link>
          </div>
          <p className="mt-6 text-sm text-bordeaux/60">Anciennement The Girls Club</p>
        </div>
        <div aria-hidden className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-rose/60 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-rose-dark/30 blur-3xl" />
      </section>

      {/* Catégories */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map((c) => (
            <Link
              key={c.value}
              to={`/evenements?categorie=${c.value}`}
              className="card flex flex-col items-center gap-3 p-5 text-center transition hover:-translate-y-1 hover:shadow-md"
            >
              <span className={`flex h-14 w-14 items-center justify-center rounded-full ${c.className}`}>
                <CategoryIcon category={c.value} size={28} />
              </span>
              <span className="font-semibold">{c.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Prochains événements */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-script text-2xl text-rose-dark">On se retrouve ?</p>
            <h2 className="text-3xl md:text-4xl">
              Nos prochains événements <InlineHeart className="text-rose-dark" />
            </h2>
          </div>
          <Link to="/evenements" className="btn-secondary">
            Voir tout
          </Link>
        </div>
        {events.loading && <Loader />}
        {events.error && <p className="text-center">Les événements ne sont pas disponibles pour le moment.</p>}
        {events.data && events.data.length === 0 && (
          <p className="card p-8 text-center">Pas d'événement prévu pour l'instant, revenez vite !</p>
        )}
        {events.data && events.data.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.data.slice(0, 3).map((e) => (
              <EventCard key={e.id_event} event={e} />
            ))}
          </div>
        )}
      </section>

      {/* Valeurs */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <div className="rounded-3xl bg-bordeaux px-6 py-12 text-center text-on-bordeaux md:px-12">
          <h2 className="text-3xl md:text-4xl">L'esprit Sudettes</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {VALUES.map(({ Icon, title, text }) => (
              <div key={title} className="flex flex-col items-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-on-bordeaux/15">
                  <Icon size={28} />
                </span>
                <h3 className="mt-3 text-xl">{title}</h3>
                <p className="mt-2 text-sm opacity-85">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Derniers événements passés */}
      {past.data && past.data.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-script text-2xl text-rose-dark">Ça s'est passé chez nous</p>
              <h2 className="text-3xl md:text-4xl">Nos derniers événements</h2>
            </div>
            <Link to="/evenements?periode=passes" className="btn-secondary">
              Tous les événements passés
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {past.data.slice(0, 3).map((e) => (
              <EventCard key={e.id_event} event={e} past />
            ))}
          </div>
        </section>
      )}

      {/* Aperçu galerie */}
      {photos.data && photos.data.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-script text-2xl text-rose-dark">Souvenirs</p>
              <h2 className="text-3xl md:text-4xl">En images</h2>
            </div>
            <Link to="/galerie" className="btn-secondary">
              Toute la galerie
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {photos.data.slice(0, 4).map((p) => (
              <img key={p.id_photo} src={p.url} alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" />
            ))}
          </div>
        </section>
      )}

      {/* Appel à l'action */}
      <section className="mx-auto max-w-3xl px-4 pt-20 text-center">
        <h2 className="text-3xl md:text-4xl">Une idée, un partenariat ?</h2>
        <p className="mt-3 text-bordeaux/80">Asso, marque ou simple curieuse : on adore les nouvelles rencontres.</p>
        <Link to="/contact" className="btn-primary mt-6">
          Nous écrire
        </Link>
      </section>
    </>
  );
}
