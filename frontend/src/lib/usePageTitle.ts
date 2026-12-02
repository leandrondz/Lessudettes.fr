import { useEffect } from "react";

const SITE = "Les Sudettes";

// Change le titre de l'onglet : "Galerie · Les Sudettes". Sans titre : titre par défaut du site.
export function usePageTitle(title?: string | null) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : `${SITE} · Événements à Marseille`;
  }, [title]);
}
