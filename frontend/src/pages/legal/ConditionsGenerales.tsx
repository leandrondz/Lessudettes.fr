import { Link } from "react-router-dom";
import { usePageTitle } from "../../lib/usePageTitle";
import { LEGAL } from "../../lib/legal";
import { Fill, LegalPage, LegalSection, MailLink } from "../../components/legal";

export default function ConditionsGenerales() {
  usePageTitle("Conditions générales");
  return (
    <LegalPage
      title="Conditions générales"
      intro="Les règles de réservation, de paiement et d'annulation de nos événements."
    >
      <LegalSection title="1. Objet">
        <p>
          Ces conditions s'appliquent à toute réservation d'un événement organisé par {LEGAL.nom} sur ce site. Réserver
          implique de les avoir lues et acceptées.
        </p>
      </LegalSection>

      <LegalSection title="2. Réservation">
        <p>
          La réservation se fait depuis la page de l'événement, en indiquant vos prénom, nom, email et le nombre de
          places souhaitées, puis en réglant votre commande sur la page de paiement sécurisée. Les places sont bloquées
          pendant environ 30 minutes, le temps du paiement. Un email de confirmation vous est envoyé une fois le
          paiement reçu.
        </p>
        <p>La réservation devient définitive à réception du paiement.</p>
        <p>
          Âge minimum pour participer : <Fill value={LEGAL.ageMinimum} label="âge minimum (ex. 18 ans)" />.
        </p>
      </LegalSection>

      <LegalSection title="3. Prix et paiement">
        <p>
          Les prix sont indiqués en euros, par personne, sur la page de chaque événement.{" "}
          <Fill value={LEGAL.mentionTva} label="mention TVA (ex. « TVA non applicable, art. 293 B du CGI »)" />.
        </p>
        <p>
          Le paiement s'effectue en ligne par carte bancaire via notre prestataire sécurisé Stripe, ou selon les
          modalités indiquées par l'équipe dans l'email de confirmation.
        </p>
      </LegalSection>

      <LegalSection title="4. Pas de droit de rétractation">
        <p>
          Nos événements sont des activités de loisirs prévues à une date précise. Conformément à l'article L221-28 12°
          du Code de la consommation, le droit de rétractation de 14 jours ne s'applique pas. Les possibilités
          d'annulation sont celles décrites ci-dessous.
        </p>
      </LegalSection>

      <LegalSection title="5. Annulation par la participante">
        <p>
          <Fill
            value={LEGAL.annulation}
            label="vos règles d'annulation et de remboursement (ex. remboursement intégral jusqu'à 7 jours avant l'événement)"
          />
        </p>
        <p>Pour annuler, écrivez-nous à <MailLink /> en précisant l'événement et le nom de la réservation.</p>
      </LegalSection>

      <LegalSection title="6. Annulation ou modification par Les Sudettes">
        <p>
          Si nous devons annuler un événement (météo, nombre de participantes insuffisant, imprévu d'un prestataire…),
          vous êtes prévenue par email et intégralement remboursée. En cas de changement important (date, lieu), vous
          pouvez choisir entre maintenir votre réservation ou être remboursée.
        </p>
      </LegalSection>

      <LegalSection title="7. Liste d'attente">
        <p>
          Quand un événement est complet, vous pouvez vous inscrire sur la liste d'attente. Cette inscription ne garantit
          pas une place : si une place se libère, nous prévenons les personnes inscrites par email, dans l'ordre
          d'inscription.
        </p>
      </LegalSection>

      <LegalSection title="8. Participation">
        <p>
          Pour les activités sportives, chaque participante s'assure que sa condition physique lui permet d'y prendre
          part et suit les consignes de l'équipe et des intervenants. Le niveau conseillé est indiqué sur la page de
          l'événement. Les objets personnels restent sous la responsabilité de chacune.
        </p>
      </LegalSection>

      <LegalSection title="9. Photos pendant les événements">
        <p>
          Des photos peuvent être prises pendant nos événements et publiées dans la galerie du site et sur notre compte
          Instagram. Si vous ne souhaitez pas apparaître, dites-le à l'équipe sur place, ou demandez le retrait d'une
          photo à tout moment à <MailLink />.
        </p>
      </LegalSection>

      <LegalSection title="10. Données personnelles">
        <p>
          Les données collectées lors de la réservation sont traitées comme expliqué dans notre{" "}
          <Link to="/confidentialite" className="underline">politique de confidentialité</Link>.
        </p>
      </LegalSection>

      <LegalSection title="11. Réclamations et litiges">
        <p>
          Pour toute réclamation, contactez-nous d'abord à <MailLink /> : nous cherchons toujours une solution amiable.
          À défaut, vous pouvez recourir gratuitement au médiateur de la consommation :{" "}
          <Fill value={LEGAL.mediateur} label="nom et site du médiateur, si vous y êtes soumises" />.
        </p>
        <p>Ces conditions sont soumises au droit français.</p>
      </LegalSection>
    </LegalPage>
  );
}
