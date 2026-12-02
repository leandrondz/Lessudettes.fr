// Modèles des emails envoyés par le site, aux couleurs des Sudettes.
import type { Mail } from "./mailer.js";

const BORDEAUX = "#650e1e";
const ROSE = "#fac1e1";
const ROSE_LIGHT = "#fdeef6";

const site = () => process.env.FRONTEND_URL ?? "http://localhost:5173";

// Tout texte venant d'un visiteur passe par ici : impossible d'injecter du HTML dans un email
function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const euros = (cents: number) =>
  cents === 0 ? "Gratuit" : (cents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

const date = (d: Date) =>
  d.toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

type EventInfo = { title: string; slug: string; start_at: Date; lieu: string };

// Gabarit commun : bandeau bordeaux, carte blanche, bouton rose
function layout(opts: { title: string; body: string; button?: { label: string; url: string } }) {
  const button = opts.button
    ? `<p style="margin:28px 0 8px"><a href="${opts.button.url}" style="background:${BORDEAUX};color:${ROSE};padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:bold;display:inline-block">${esc(opts.button.label)}</a></p>`
    : "";
  return `<!doctype html><html lang="fr"><body style="margin:0;background:${ROSE_LIGHT};font-family:Arial,Helvetica,sans-serif;color:${BORDEAUX}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${ROSE_LIGHT};padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px;overflow:hidden">
      <tr><td style="background:${BORDEAUX};padding:22px 28px;color:${ROSE};font-family:Georgia,serif;font-size:26px;font-weight:bold">les sudettes</td></tr>
      <tr><td style="padding:28px">
        <h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:24px">${esc(opts.title)}</h1>
        <div style="font-size:15px;line-height:1.6">${opts.body}</div>
        ${button}
      </td></tr>
      <tr><td style="background:${ROSE};padding:16px 28px;font-size:12px">Good vibes · Les Sudettes, Marseille · <a href="${site()}" style="color:${BORDEAUX}">${site().replace(/^https?:\/\//, "")}</a></td></tr>
    </table>
  </td></tr></table></body></html>`;
}

function eventBlock(e: EventInfo, extra = "") {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="background:${ROSE_LIGHT};border-radius:14px;padding:14px 18px;margin:16px 0;width:100%"><tr><td style="font-size:14px;line-height:1.7">
    <strong style="font-size:16px">${esc(e.title)}</strong><br>
    Quand : ${esc(date(e.start_at))}<br>
    Où : ${esc(e.lieu)}${extra}
  </td></tr></table>`;
}

const eventUrl = (e: EventInfo) => `${site()}/evenements/${e.slug}`;

// ---------- Réservations ----------

export function reservationReceived(r: { first_name: string; email: string; quantity: number; price: number }, e: EventInfo): Mail {
  const places = `${r.quantity} place${r.quantity > 1 ? "s" : ""}`;
  return {
    to: r.email,
    subject: `Réservation enregistrée : ${e.title}`,
    text: `Bonjour ${r.first_name},\n\nVotre réservation de ${places} pour « ${e.title} » (${date(e.start_at)}, ${e.lieu}) est bien enregistrée. Montant : ${euros(r.price)}.\nL'équipe vous recontacte pour finaliser le paiement.\n\nÀ très vite,\nLes Sudettes`,
    html: layout({
      title: `Merci ${r.first_name} !`,
      body: `<p>Votre réservation est bien enregistrée.</p>${eventBlock(e, `<br>Places : ${places}<br>Montant : <strong>${euros(r.price)}</strong>`)}<p>Le paiement en ligne arrive bientôt : l'équipe vous recontacte pour le finaliser. Vous recevrez un email de confirmation dès que c'est réglé.</p>`,
      button: { label: "Voir l'événement", url: eventUrl(e) },
    }),
  };
}

export function reservationConfirmed(r: { first_name: string; email: string; quantity: number; price?: number }, e: EventInfo): Mail {
  const intro = r.price === 0 ? "votre inscription est bien enregistrée" : "votre paiement est bien reçu";
  return {
    to: r.email,
    subject: `C'est confirmé : ${e.title}`,
    text: `Bonjour ${r.first_name},\n\n${intro[0].toUpperCase() + intro.slice(1)} : vos ${r.quantity} place(s) pour « ${e.title} » sont confirmées.\n${date(e.start_at)} · ${e.lieu}\n\nOn a hâte de vous voir !\nLes Sudettes`,
    html: layout({
      title: "Votre place est confirmée !",
      body: `<p>Bonjour ${esc(r.first_name)}, ${intro}. On a hâte de vous voir !</p>${eventBlock(e, `<br>Places : ${r.quantity}`)}`,
      button: { label: "Voir l'événement", url: eventUrl(e) },
    }),
  };
}

export function reservationCancelled(r: { first_name: string; email: string }, e: EventInfo): Mail {
  return {
    to: r.email,
    subject: `Réservation annulée : ${e.title}`,
    text: `Bonjour ${r.first_name},\n\nVotre réservation pour « ${e.title} » a été annulée. Une question ? Répondez simplement à cet email.\n\nLes Sudettes`,
    html: layout({
      title: "Réservation annulée",
      body: `<p>Bonjour ${esc(r.first_name)}, votre réservation pour l'événement ci-dessous a été annulée.</p>${eventBlock(e)}<p>Une question ? Répondez simplement à cet email.</p>`,
      button: { label: "Voir nos autres événements", url: `${site()}/evenements` },
    }),
  };
}

// Comment la personne est remboursée quand on annule
export type RefundMode = "stripe" | "manual" | "none";

function refundText(mode: RefundMode, amount: number) {
  if (mode === "stripe")
    return `Votre paiement de ${euros(amount)} vous est intégralement remboursé sur le moyen de paiement utilisé. Selon votre banque, il apparaît sous 5 à 10 jours ouvrés.`;
  if (mode === "manual")
    return `Vous serez intégralement remboursée de ${euros(amount)} : l'équipe vous contacte très vite pour organiser le remboursement.`;
  return "Aucun paiement n'avait été effectué : vous n'avez rien à faire.";
}

// L'équipe annule tout l'événement
export function eventCancelled(
  r: { first_name: string; email: string; price: number },
  e: EventInfo,
  refund: RefundMode,
  message?: string,
): Mail {
  const note = message
    ? `<p style="background:${ROSE_LIGHT};border-radius:12px;padding:12px 16px"><strong>Le mot de l'équipe :</strong><br>${esc(message).replace(/\n/g, "<br>")}</p>`
    : "";
  return {
    to: r.email,
    subject: `Événement annulé : ${e.title}`,
    text: `Bonjour ${r.first_name},\n\nNous sommes vraiment désolées : l'événement « ${e.title} » (${date(e.start_at)}, ${e.lieu}) est annulé.${message ? `\n\nLe mot de l'équipe : ${message}` : ""}\n\n${refundText(refund, r.price)}\n\nUne question ? Répondez simplement à cet email.\n\nLes Sudettes`,
    html: layout({
      title: "Événement annulé",
      body: `<p>Bonjour ${esc(r.first_name)}, nous sommes vraiment désolées : l'événement ci-dessous est annulé.</p>${eventBlock(e)}${note}<p><strong>${refundText(refund, r.price)}</strong></p><p>Une question ? Répondez simplement à cet email. On espère vous retrouver très vite à un prochain événement.</p>`,
      button: { label: "Voir nos autres événements", url: `${site()}/evenements` },
    }),
  };
}

// Remboursement d'une seule réservation (depuis l'admin)
export function reservationRefunded(r: { first_name: string; email: string; price: number }, e: EventInfo, viaStripe: boolean): Mail {
  const how = viaStripe
    ? "Il est fait sur le moyen de paiement utilisé et apparaît sous 5 à 10 jours ouvrés selon votre banque."
    : "";
  return {
    to: r.email,
    subject: `Remboursement : ${e.title}`,
    text: `Bonjour ${r.first_name},\n\nVotre réservation pour « ${e.title} » est annulée et vous avez été remboursée de ${euros(r.price)}. ${how}\n\nLes Sudettes`,
    html: layout({
      title: "Vous avez été remboursée",
      body: `<p>Bonjour ${esc(r.first_name)}, votre réservation pour l'événement ci-dessous est annulée et vous avez été remboursée de <strong>${euros(r.price)}</strong>. ${how}</p>${eventBlock(e)}<p>Une question ? Répondez simplement à cet email.</p>`,
      button: { label: "Voir nos autres événements", url: `${site()}/evenements` },
    }),
  };
}

// ---------- Liste d'attente ----------

export function waitlistEventCancelled(w: { first_name: string; email: string }, e: EventInfo): Mail {
  return {
    to: w.email,
    subject: `Événement annulé : ${e.title}`,
    text: `Bonjour ${w.first_name},\n\nVous étiez sur la liste d'attente de « ${e.title} » : l'événement est malheureusement annulé. On espère vous voir à un prochain événement !\n\nLes Sudettes`,
    html: layout({
      title: "Événement annulé",
      body: `<p>Bonjour ${esc(w.first_name)}, vous étiez sur la liste d'attente de l'événement ci-dessous : il est malheureusement annulé.</p>${eventBlock(e)}<p>On espère vous retrouver à un prochain événement !</p>`,
      button: { label: "Voir nos autres événements", url: `${site()}/evenements` },
    }),
  };
}

export function waitlistJoined(w: { first_name: string; email: string; position: number }, e: EventInfo): Mail {
  return {
    to: w.email,
    subject: `Liste d'attente : ${e.title}`,
    text: `Bonjour ${w.first_name},\n\nVous êtes n°${w.position} sur la liste d'attente de « ${e.title} ». Si une place se libère, on vous prévient en priorité.\n\nLes Sudettes`,
    html: layout({
      title: "Vous êtes sur la liste d'attente",
      body: `<p>Bonjour ${esc(w.first_name)}, l'événement est complet mais vous êtes <strong>n°${w.position}</strong> sur la liste d'attente.</p>${eventBlock(e)}<p>Si une place se libère, on vous prévient en priorité par email.</p>`,
    }),
  };
}

export function waitlistSpotAvailable(w: { first_name: string; email: string }, e: EventInfo): Mail {
  return {
    to: w.email,
    subject: `Une place s'est libérée : ${e.title}`,
    text: `Bonjour ${w.first_name},\n\nBonne nouvelle : une place s'est libérée pour « ${e.title} ». Réservez vite, les places partent très rapidement : ${eventUrl(e)}\n\nLes Sudettes`,
    html: layout({
      title: "Une place s'est libérée !",
      body: `<p>Bonjour ${esc(w.first_name)}, bonne nouvelle : une place vient de se libérer.</p>${eventBlock(e)}<p><strong>Faites vite</strong>, les places partent très rapidement et d'autres personnes attendent aussi.</p>`,
      button: { label: "Réserver maintenant", url: eventUrl(e) },
    }),
  };
}

// ---------- Contact ----------

export function contactToTeam(m: { name: string; email: string; message: string }): Mail {
  return {
    to: process.env.TEAM_EMAIL ?? "equipe@localhost",
    replyTo: m.email,
    subject: `Nouveau message de ${m.name}`,
    text: `${m.name} (${m.email}) a écrit :\n\n${m.message}`,
    html: layout({
      title: "Nouveau message sur le site",
      body: `<p><strong>${esc(m.name)}</strong> (${esc(m.email)}) a écrit :</p><blockquote style="margin:16px 0;padding:12px 16px;background:${ROSE_LIGHT};border-radius:12px;white-space:pre-line">${esc(m.message)}</blockquote><p>Répondez depuis l'espace admin ou directement à cet email.</p>`,
      button: { label: "Ouvrir l'espace admin", url: `${site()}/admin` },
    }),
  };
}

export function contactReply(m: { name: string; email: string; message: string }, reply: string): Mail {
  return {
    to: m.email,
    replyTo: process.env.TEAM_EMAIL,
    subject: "Réponse des Sudettes à votre message",
    text: `Bonjour ${m.name},\n\n${reply}\n\nLes Sudettes\n\n---\nVotre message :\n${m.message}`,
    html: layout({
      title: `Bonjour ${m.name},`,
      body: `<div style="white-space:pre-line">${esc(reply)}</div><p style="margin-top:20px">À très vite,<br>Les Sudettes</p><p style="margin-top:24px;font-size:12px;opacity:.7">Votre message :</p><blockquote style="margin:4px 0;padding:10px 14px;background:${ROSE_LIGHT};border-radius:12px;font-size:13px;white-space:pre-line">${esc(m.message)}</blockquote>`,
    }),
  };
}
