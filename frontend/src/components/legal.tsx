import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "./ui";
import { LEGAL } from "../lib/legal";

// Valeur légale, ou repère jaune bien visible tant qu'elle n'est pas renseignée dans lib/legal.ts
export function Fill({ value, label }: { value?: string; label: string }) {
  if (value) return <>{value}</>;
  return <mark className="rounded bg-yellow-200 px-1 font-semibold text-neutral-900">[À compléter : {label}]</mark>;
}

export function LegalPage({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <>
      <PageHeader title={title} script="Infos pratiques">
        {intro}
      </PageHeader>
      <section className="mx-auto max-w-3xl px-4">
        <div className="card flex flex-col gap-8 p-8 leading-relaxed md:p-10">
          {children}
          <p className="border-t border-bordeaux/10 pt-6 text-sm text-bordeaux/60">Dernière mise à jour : {LEGAL.miseAJour}</p>
        </div>
        <nav className="mt-6 flex flex-wrap justify-center gap-3 text-sm">
          <Link to="/mentions-legales" className="underline">Mentions légales</Link>
          <Link to="/confidentialite" className="underline">Confidentialité</Link>
          <Link to="/conditions-generales" className="underline">Conditions générales</Link>
        </nav>
      </section>
    </>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-2xl">{title}</h2>
      <div className="flex flex-col gap-3 text-bordeaux/85">{children}</div>
    </section>
  );
}

export function MailLink() {
  return (
    <a href={`mailto:${LEGAL.email}`} className="font-semibold underline">
      {LEGAL.email}
    </a>
  );
}
