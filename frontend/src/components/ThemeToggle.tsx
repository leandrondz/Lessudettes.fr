import { useState } from "react";
import { MoonIcon, SunIcon } from "./icons";

const STORAGE_KEY = "sudettes-theme";

// Bouton mode clair / mode sombre. Le thème de départ est appliqué par le script de index.html.
export default function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // stockage indisponible (navigation privée…) : le thème ne sera juste pas mémorisé
    }
    setDark(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="rounded-full p-2 text-bordeaux transition hover:bg-rose"
      aria-label={dark ? "Passer en mode clair" : "Passer en mode sombre"}
      title={dark ? "Mode clair" : "Mode sombre"}
    >
      {dark ? <SunIcon size={22} /> : <MoonIcon size={22} />}
    </button>
  );
}
