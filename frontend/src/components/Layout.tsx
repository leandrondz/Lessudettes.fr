import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { CloseIcon, InstagramIcon, LogoMark, MailIcon, MenuIcon } from "./icons";
import { InlineHeart } from "./ui";
import { INSTAGRAM_URL } from "../lib/api";
import ThemeToggle from "./ThemeToggle";

const YEAR = new Date().getFullYear();

const LINKS = [
  { to: "/", label: "Accueil" },
  { to: "/evenements", label: "Événements" },
  { to: "/evenements?periode=passes", label: "Événements passés" },
  { to: "/galerie", label: "Galerie" },
  { to: "/a-propos", label: "À propos" },
  { to: "/contact", label: "Contact" },
];

// Lien actif : même page ET même onglet (?periode=passes) pour distinguer "Événements" et "Événements passés"
function useIsActive() {
  const { pathname, search } = useLocation();
  const pastTab = new URLSearchParams(search).get("periode") === "passes";
  return (to: string) => {
    const [path, query] = to.split("?");
    if (path === "/") return pathname === "/";
    if (path === "/evenements") {
      if (pathname === "/evenements") return Boolean(query) === pastTab;
      return !query && pathname.startsWith("/evenements/"); // page d'un événement : seul "Événements" est actif
    }
    return pathname.startsWith(path);
  };
}

function Logo({ size = 36, inverted = false }: { size?: number; inverted?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <LogoMark size={size} inverted={inverted} />
      <span className="font-display text-2xl font-extrabold">les sudettes</span>
    </span>
  );
}

function Navbar() {
  const [open, setOpen] = useState(false);
  const isActive = useIsActive();

  const linkClass = (to: string) =>
    `rounded-full px-3.5 py-2 text-sm font-semibold transition ${
      isActive(to) ? "bg-bordeaux text-on-bordeaux" : "text-bordeaux hover:bg-rose"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-rose bg-rose-light/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/" aria-label="Les Sudettes, accueil">
          <Logo />
        </Link>

        <div className="hidden items-center gap-1 xl:flex">
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} className={linkClass(l.to)} aria-current={isActive(l.to) ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link to="/evenements" className="btn-primary hidden xl:inline-flex">
            Réserver
          </Link>
          <button
            type="button"
            className="rounded-full p-2 hover:bg-rose xl:hidden"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <CloseIcon size={24} /> : <MenuIcon size={24} />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="flex flex-col gap-1 border-t border-rose px-4 py-3 xl:hidden" onClick={() => setOpen(false)}>
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} className={linkClass(l.to)}>
              {l.label}
            </Link>
          ))}
          <Link to="/evenements" className="btn-primary mt-2 justify-center">
            Réserver
          </Link>
        </div>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="mt-24 bg-bordeaux text-on-bordeaux">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
        <div>
          <Logo size={40} inverted />
          <p className="mt-2 font-script text-2xl text-rose-dark">
            Good vibes <InlineHeart />
          </p>
          <p className="mt-3 text-sm opacity-80">
            Événements lifestyle, bien-être et solidaires à Marseille.
            <br />
            Anciennement The Girls Club.
          </p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <p className="font-semibold">Le site</p>
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="opacity-80 hover:underline hover:opacity-100">
              {l.label}
            </Link>
          ))}
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <p className="font-semibold">Nous suivre</p>
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 opacity-80 hover:underline hover:opacity-100"
          >
            <InstagramIcon size={18} /> Instagram
          </a>
          <Link to="/contact" className="flex items-center gap-2 opacity-80 hover:underline hover:opacity-100">
            <MailIcon size={18} /> Nous écrire
          </Link>
          <Link to="/admin" className="mt-4 text-xs opacity-50 hover:opacity-100">
            Espace admin
          </Link>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-on-bordeaux/15 px-4 py-4 text-center text-xs">
        <span className="opacity-70">© {YEAR} Les Sudettes · Marseille</span>
        <Link to="/mentions-legales" className="opacity-70 hover:underline hover:opacity-100">Mentions légales</Link>
        <Link to="/confidentialite" className="opacity-70 hover:underline hover:opacity-100">Confidentialité</Link>
        <Link to="/conditions-generales" className="opacity-70 hover:underline hover:opacity-100">Conditions générales</Link>
      </div>
    </footer>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
