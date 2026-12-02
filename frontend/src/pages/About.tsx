import { usePageTitle } from "../lib/usePageTitle";
import { Link } from "react-router-dom";
import { CATEGORIES } from "../lib/api";
import type { Category } from "../lib/api";
import { InlineHeart, PageHeader } from "../components/ui";
import { CategoryIcon, LogoMark } from "../components/icons";

const DESCRIPTIONS: Record<Category, string> = {
  SPORT: "Yoga, running, randonnées : bouger ensemble, à son rythme.",
  FOOD: "Brunchs, ateliers et bonnes adresses à partager.",
  SOLIDAIRE: "Collectes et actions avec les associations marseillaises.",
  VOYAGE: "Escapades et week-ends pour découvrir de nouveaux horizons.",
  LIFESTYLE: "Shootings photo, garden parties et ateliers créatifs dans une ambiance girly.",
};

export default function About() {
  usePageTitle("Qui sommes-nous ?");
  return (
    <>
      <PageHeader title="Qui sommes-nous ?" script="Les Sudettes">
        Anciennement The Girls Club : une équipe, des idées, des événements, et une seule identité.
      </PageHeader>

      <section className="mx-auto max-w-3xl px-4">
        <div className="card p-8 text-lg leading-relaxed md:p-10">
          <LogoMark size={56} className="mb-4" />
          <p>
            Les Sudettes, c'est une bande de filles du Sud qui avait envie de créer des moments simples et joyeux :
            se retrouver autour d'un brunch, bouger au bord de la mer, partir à l'aventure… et donner un coup de main
            là où on peut.
          </p>
          <p className="mt-4">
            Nos événements sont ouverts à toutes celles qui veulent rencontrer du monde, prendre soin d'elles et
            participer à des actions solidaires à Marseille.
          </p>
          <p className="mt-6 font-script text-3xl text-rose-dark">
            Good vibes only <InlineHeart />
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-16">
        <h2 className="mb-8 text-center text-3xl">Ce qu'on organise</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CATEGORIES.map((c) => (
            <Link key={c.value} to={`/evenements?categorie=${c.value}`} className="card p-6 transition hover:-translate-y-1 hover:shadow-md">
              <span className={`flex h-12 w-12 items-center justify-center rounded-full ${c.className}`}>
                <CategoryIcon category={c.value} size={24} />
              </span>
              <h3 className="mt-3 text-xl">{c.label}</h3>
              <p className="mt-2 text-sm text-bordeaux/75">{DESCRIPTIONS[c.value]}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto flex max-w-3xl flex-wrap justify-center gap-3 px-4 pt-16">
        <Link to="/evenements" className="btn-primary">Voir les prochains événements</Link>
        <Link to="/evenements?periode=passes" className="btn-secondary">Nos événements passés</Link>
      </section>
    </>
  );
}
