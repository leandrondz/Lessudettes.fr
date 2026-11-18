// Icônes dessinées pour Les Sudettes (SVG maison, aucun emoji).
// Elles prennent la couleur du texte (currentColor) : elles s'adaptent donc au mode clair / sombre.
import type { ReactNode, SVGProps } from "react";
import type { Category } from "../lib/api";

type IconProps = SVGProps<SVGSVGElement> & { size?: number | string };

function Icon({ size = 20, children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

// ---------- Catégories ----------

// Sport & bien-être : silhouette en posture de yoga
export const SportIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="4.5" r="2" />
    <path d="M12 7.5v5.5" />
    <path d="M5 9.5c2.5 1.2 4.6 1.8 7 1.8s4.5-.6 7-1.8" />
    <path d="M6 19c1.8-2.6 3.8-4 6-4s4.2 1.4 6 4" />
    <path d="M4 19.5h16" />
  </Icon>
);

// Food : fourchette et couteau
export const FoodIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 3v5.5a2.5 2.5 0 0 0 5 0V3" />
    <path d="M8.5 3v18" />
    <path d="M17.5 21V3c-2.2 1.6-3.3 4.2-3.3 7.5V13h3.3" />
  </Icon>
);

// Solidaire : une main qui porte un cœur
export const SolidaireIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 11s-3.2-1.9-3.2-4.2A1.9 1.9 0 0 1 12 5.5a1.9 1.9 0 0 1 3.2 1.3C15.2 9.1 12 11 12 11z" />
    <path d="M3 14.5h3.2l3.6 2.5h4.4a1.7 1.7 0 0 0 0-3.4h-2.9" />
    <path d="M15.6 15.4l3.1-2a1.5 1.5 0 0 1 1.9 2.3L15.8 20H6.2L3 18" />
  </Icon>
);

// Voyage : soleil qui se couche sur la mer
export const VoyageIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 14a5 5 0 0 1 10 0" />
    <path d="M12 4.5v2M5.3 7.3l1.4 1.4M18.7 7.3l-1.4 1.4M3 14h1.5M19.5 14H21" />
    <path d="M3 17.5c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1" />
    <path d="M6 20.5c1.2 0 1.2-.8 2.4-.8s1.2.8 2.4.8 1.2-.8 2.4-.8 1.2.8 2.4.8 1.2-.8 2.4-.8" />
  </Icon>
);

// Lifestyle & beauté : un nœud (ruban)
export const LifestyleIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 11.5C10 8.3 6.3 6.3 4.3 8s-.3 6.4 2.8 6.4c2 0 3.8-1.3 4.9-2.9z" />
    <path d="M12 11.5c2-3.2 5.7-5.2 7.7-3.5s.3 6.4-2.8 6.4c-2 0-3.8-1.3-4.9-2.9z" />
    <circle cx="12" cy="11.7" r="1.6" />
    <path d="M11 13.2L8.6 20M13 13.2l2.4 6.8" />
  </Icon>
);

// Programme / liste
export const ListIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 6.5h11M9 12h11M9 17.5h11" />
    <circle cx="4.8" cy="6.5" r="1" fill="currentColor" />
    <circle cx="4.8" cy="12" r="1" fill="currentColor" />
    <circle cx="4.8" cy="17.5" r="1" fill="currentColor" />
  </Icon>
);

// Dress code : un cintre
export const HangerIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 8.5V7.6a1.9 1.9 0 1 1 1.9-1.9" />
    <path d="M12 8.5l8.6 6.2a1.6 1.6 0 0 1-.9 2.9H4.3a1.6 1.6 0 0 1-.9-2.9z" />
  </Icon>
);

const CATEGORY_ICONS: Record<Category, (p: IconProps) => ReactNode> = {
  SPORT: SportIcon,
  FOOD: FoodIcon,
  SOLIDAIRE: SolidaireIcon,
  VOYAGE: VoyageIcon,
  LIFESTYLE: LifestyleIcon,
};

export function CategoryIcon({ category, ...p }: IconProps & { category: Category }) {
  const C = CATEGORY_ICONS[category];
  return <C {...p} />;
}

// ---------- Interface ----------

export const HeartIcon = ({ filled, ...p }: IconProps & { filled?: boolean }) => (
  <Icon {...p} fill={filled ? "currentColor" : "none"}>
    <path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />
  </Icon>
);

export const CalendarIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
    <path d="M8 14h2M14 14h2M8 17h2" />
  </Icon>
);

export const PinIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
    <circle cx="12" cy="10" r="2.3" />
  </Icon>
);

export const EuroIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M17.5 6.2A6.8 6.8 0 1 0 17.5 17.8" />
    <path d="M4 10h9M4 14h9" />
  </Icon>
);

export const TicketIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 6.5h16V10a2 2 0 0 0 0 4v3.5H4V14a2 2 0 0 0 0-4z" />
    <path d="M14.5 6.5v2M14.5 11v2M14.5 15.5v2" />
  </Icon>
);

export const ClockIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Icon>
);

export const HistoryIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 12a8 8 0 1 0 2.4-5.7" />
    <path d="M4 4.5V8h3.5" />
    <path d="M12 8v4l2.5 1.5" />
  </Icon>
);

export const MailIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
    <path d="M3.5 7l8.5 6 8.5-6" />
  </Icon>
);

// Enveloppe avec un cœur : message envoyé / réservation confirmée
export const LoveLetterIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3" y="6.5" width="18" height="13" rx="2.5" />
    <path d="M3.5 8l8.5 6 8.5-6" />
    <path d="M12 6.2S9.6 4.8 9.6 3.4a1.2 1.2 0 0 1 2.4-.5 1.2 1.2 0 0 1 2.4.5c0 1.4-2.4 2.8-2.4 2.8z" />
  </Icon>
);

export const InstagramIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle cx="12" cy="12" r="3.8" />
    <circle cx="17.2" cy="6.8" r=".6" fill="currentColor" />
  </Icon>
);

export const CameraIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 8.5h3l1.8-2.8h6.4L17 8.5h3v10.5H4z" />
    <circle cx="12" cy="13.5" r="3.3" />
  </Icon>
);

export const HandshakeIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 9.5l3-3 3.5 1.5" />
    <path d="M21.5 9.5l-3-3-5 2-3.3 2.6a1.4 1.4 0 0 0 1.8 2.1L14 11.5l4.5 4" />
    <path d="M5.5 6.5l-1 7.5 4 3.5a1.4 1.4 0 0 0 2-2l1 1a1.4 1.4 0 0 0 2-2l.5.5a1.4 1.4 0 0 0 2-2" />
  </Icon>
);

export const UsersIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 20a6 6 0 0 1 12 0" />
    <circle cx="17" cy="9" r="2.4" />
    <path d="M16 14.2a4.8 4.8 0 0 1 5 4.8" />
  </Icon>
);

export const LeafIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 19C5 10.5 10.5 5 20 4c-.8 9.4-6.4 15-15 15z" />
    <path d="M5 19l7.5-7.5" />
  </Icon>
);

export const SparkleIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3.5l1.9 5 5 1.9-5 1.9-1.9 5-1.9-5-5-1.9 5-1.9z" />
    <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
  </Icon>
);

export const SunIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
  </Icon>
);

export const MoonIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6z" />
  </Icon>
);

export const MenuIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Icon>
);

export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

export const ArrowRightIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Icon>
);

export const ArrowLeftIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Icon>
);

export const ImageIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
    <circle cx="9" cy="10" r="1.8" />
    <path d="M20.5 16l-4.5-4.5L7 19.5" />
  </Icon>
);

// ---------- Logo Les Sudettes ----------
// Un cœur dans lequel le soleil se couche sur la mer : le Sud, la bienveillance, Marseille.
// inverted : version pour fond bordeaux (cœur clair, vagues foncées), utilisée dans le footer
export function LogoMark({ size = 36, className = "", inverted = false }: { size?: number; className?: string; inverted?: boolean }) {
  const heart = inverted ? "var(--color-rose-light)" : "var(--color-bordeaux)";
  const wave = inverted ? "var(--color-bordeaux)" : "var(--color-rose-light)";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <path
        d="M24 43S5 31.6 5 17.8A10.3 10.3 0 0 1 24 12.2a10.3 10.3 0 0 1 19 5.6C43 31.6 24 43 24 43z"
        fill={heart}
      />
      <circle cx="24" cy="25" r="6" fill="var(--color-rose-dark)" />
      <path
        d="M11 27.5c2.2 0 2.2-1.6 4.4-1.6s2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6"
        fill="none"
        stroke={wave}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M15 32.5c1.8 0 1.8-1.3 3.6-1.3s1.8 1.3 3.6 1.3 1.8-1.3 3.6-1.3 1.8 1.3 3.6 1.3 1.8-1.3 3.6-1.3"
        fill="none"
        stroke={wave}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
