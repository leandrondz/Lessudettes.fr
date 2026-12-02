import { usePageTitle } from "../../lib/usePageTitle";
import { LEGAL } from "../../lib/legal";
import { Fill, LegalPage, LegalSection, MailLink } from "../../components/legal";

const DONNEES = [
  {
    quoi: "Réservation",
    donnees: "Prénom, nom, email, nombre de places, montant et statut du paiement",
    pourquoi: "Enregistrer votre réservation, vous envoyer la confirmation et les informations pratiques",
    base: "Exécution du contrat (votre réservation)",
    duree: "3 ans après l'événement ; les pièces comptables sont gardées 10 ans (obligation légale)",
  },
  {
    quoi: "Liste d'attente",
    donnees: "Prénom, nom, email, nombre de places souhaitées",
    pourquoi: "Vous prévenir si une place se libère",
    base: "Mesures prises à votre demande avant une réservation",
    duree: "Jusqu'à la date de l'événement",
  },
  {
    quoi: "Formulaire de contact",
    donnees: "Nom, email, message et notre réponse",
    pourquoi: "Répondre à votre message",
    base: "Intérêt légitime (répondre aux demandes reçues)",
    duree: "1 an après le dernier échange",
  },
];

export default function Confidentialite() {
  usePageTitle("Politique de confidentialité");
  return (
    <LegalPage
      title="Politique de confidentialité"
      intro="Quelles données nous collectons, pourquoi, et comment exercer vos droits."
    >
      <LegalSection title="Qui est responsable de vos données ?">
        <p>
          {LEGAL.nom}, <Fill value={LEGAL.adresse} label="adresse postale" />. Pour toute question sur vos données :{" "}
          <MailLink />.
        </p>
      </LegalSection>

      <LegalSection title="Les données que nous collectons">
        <p>Nous ne collectons que ce dont nous avons besoin, uniquement quand vous remplissez un formulaire :</p>
        <div className="flex flex-col gap-4">
          {DONNEES.map((d) => (
            <div key={d.quoi} className="rounded-2xl bg-rose-light/60 p-4 text-sm">
              <p className="font-display text-lg font-bold text-bordeaux">{d.quoi}</p>
              <p><strong>Données :</strong> {d.donnees}</p>
              <p><strong>Pour :</strong> {d.pourquoi}</p>
              <p><strong>Base légale :</strong> {d.base}</p>
              <p><strong>Conservation :</strong> {d.duree}</p>
            </div>
          ))}
        </div>
        <p>
          <strong>Paiement :</strong> lorsque le paiement en ligne est proposé, il est traité directement par notre
          prestataire Stripe. Vos coordonnées bancaires ne passent jamais par notre site et nous n'y avons pas accès.
        </p>
        <p>Vos données ne sont jamais vendues ni utilisées à des fins publicitaires.</p>
      </LegalSection>

      <LegalSection title="Qui peut y accéder ?">
        <p>
          Seuls les membres de l'équipe qui organisent les événements, via un espace d'administration protégé par mot
          de passe. Nos prestataires techniques y accèdent uniquement pour faire fonctionner le service :
        </p>
        <ul className="ml-5 list-disc">
          <li>l'hébergement du site : <Fill value={LEGAL.hebergeur.nom} label="nom de l'hébergeur" /> ;</li>
          <li>l'envoi des emails : <Fill value={LEGAL.serviceEmail} label="service d'envoi d'emails (Brevo, OVH…)" /> ;</li>
          <li>le paiement en ligne : Stripe.</li>
        </ul>
        <p>
          Certains prestataires, comme Stripe, peuvent traiter des données hors de l'Union européenne. Ces transferts
          sont encadrés par les garanties prévues par le RGPD (décision d'adéquation ou clauses contractuelles types de
          la Commission européenne).
        </p>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          Le site n'utilise <strong>aucun cookie publicitaire ni de mesure d'audience</strong>. Il utilise seulement :
        </p>
        <ul className="ml-5 list-disc">
          <li>un cookie technique pour garder l'équipe connectée à l'espace d'administration ;</li>
          <li>la mémorisation, dans votre navigateur, de votre choix de thème clair ou sombre.</li>
        </ul>
        <p>Ces éléments sont indispensables au fonctionnement du site et ne nécessitent pas votre consentement.</p>
      </LegalSection>

      <LegalSection title="Vos droits">
        <p>
          Vous pouvez à tout moment accéder à vos données, les faire corriger ou supprimer, vous opposer à leur
          utilisation, en limiter l'usage ou en demander une copie. Écrivez-nous à <MailLink /> : nous vous répondons
          sous un mois maximum.
        </p>
        <p>
          Si vous estimez que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL
          (
          <a href="https://www.cnil.fr" target="_blank" rel="noreferrer" className="underline">www.cnil.fr</a>).
        </p>
      </LegalSection>
    </LegalPage>
  );
}
