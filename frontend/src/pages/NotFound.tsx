import { usePageTitle } from "../lib/usePageTitle";
import { Link } from "react-router-dom";
import { LogoMark } from "../components/icons";

export default function NotFound() {
  usePageTitle("Page introuvable");
  return (
    <section className="mx-auto max-w-xl px-4 py-24 text-center">
      <LogoMark size={64} className="mx-auto mb-2" />
      <p className="font-script text-3xl text-rose-dark">Oups…</p>
      <h1 className="text-6xl">404</h1>
      <p className="mt-4 text-bordeaux/80">Cette page s'est perdue en chemin.</p>
      <Link to="/" className="btn-primary mt-8">Retour à l'accueil</Link>
    </section>
  );
}
