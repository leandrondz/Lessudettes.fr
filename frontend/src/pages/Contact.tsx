import { usePageTitle } from "../lib/usePageTitle";
import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import { api, INSTAGRAM_URL } from "../lib/api";
import { InlineHeart, PageHeader } from "../components/ui";
import { HandshakeIcon, InstagramIcon, LoveLetterIcon, PinIcon } from "../components/icons";

function Info({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose text-bordeaux">{icon}</span>
      <div>
        <p className="font-semibold">{title}</p>
        <div className="text-bordeaux/80">{children}</div>
      </div>
    </div>
  );
}

export default function Contact() {
  usePageTitle("Contact");
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState("sending");
    setError(null);
    try {
      await api("/contact", { method: "POST", body: form });
      setState("sent");
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  };

  return (
    <>
      <PageHeader title="Contact" script="Un petit mot ?">
        Une question sur un événement, une envie de partenariat ou juste dire bonjour : écrivez-nous !
      </PageHeader>
      <section className="mx-auto grid max-w-5xl gap-8 px-4 md:grid-cols-[1fr_1.4fr]">
        <div className="card flex flex-col gap-6 p-8">
          <Info icon={<PinIcon size={20} />} title="Basées à">Marseille</Info>
          <Info icon={<InstagramIcon size={20} />} title="Instagram">
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="underline">
              Suivez nos aventures
            </a>
          </Info>
          <Info icon={<HandshakeIcon size={20} />} title="Partenariats">
            Assos, marques, lieux : on étudie toutes les propositions.
          </Info>
          <p className="mt-auto font-script text-3xl text-rose-dark">
            Good vibes <InlineHeart />
          </p>
        </div>

        <div className="card p-8">
          {state === "sent" ? (
            <div className="flex flex-col items-center py-10 text-center">
              <LoveLetterIcon size={56} className="text-rose-dark" />
              <h2 className="mt-3 text-2xl">Message envoyé !</h2>
              <p className="mt-2 text-bordeaux/80">Merci, on vous répond très vite.</p>
              <button
                type="button"
                className="btn-secondary mt-6"
                onClick={() => {
                  setForm({ name: "", email: "", message: "" });
                  setState("idle");
                }}
              >
                Envoyer un autre message
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-4">
              <label className="text-sm font-semibold">
                Nom
                <input required className="field" value={form.name} autoComplete="name"
                  onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="text-sm font-semibold">
                Email
                <input required type="email" className="field" value={form.email} autoComplete="email"
                  onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </label>
              <label className="text-sm font-semibold">
                Message
                <textarea required minLength={5} rows={6} className="field" value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })} />
              </label>
              <p className="text-xs text-bordeaux/70">
                Vos informations servent uniquement à vous répondre.{" "}
                <Link to="/confidentialite" className="underline">En savoir plus</Link>
              </p>
              {error && <p className="alert-error">{error}</p>}
              <button type="submit" className="btn-primary justify-center" disabled={state === "sending"}>
                {state === "sending" ? "Envoi…" : "Envoyer"}
              </button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
