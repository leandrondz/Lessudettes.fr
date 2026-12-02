import { Link } from "react-router-dom";
import { usePageTitle } from "../../lib/usePageTitle";
import { INSTAGRAM_URL } from "../../lib/api";
import { LEGAL } from "../../lib/legal";
import { Fill, LegalPage, LegalSection, MailLink } from "../../components/legal";

export default function MentionsLegales() {
  usePageTitle("Mentions légales");
  return (
    <LegalPage title="Mentions légales">
      <LegalSection title="Éditeur du site">
        <p>
          Le site lessudettes.fr est édité par <strong>{LEGAL.nom}</strong>, <Fill value={LEGAL.forme} label="forme juridique (ex. association loi 1901)" />.
        </p>
        <ul className="flex flex-col gap-1">
          <li>Identifiant : <Fill value={LEGAL.identifiant} label="numéro RNA ou SIRET" /></li>
          <li>Siège : <Fill value={LEGAL.adresse} label="adresse postale" /></li>
          <li>Email : <MailLink /></li>
          <li>Responsable de la publication : <Fill value={LEGAL.directricePublication} label="nom et prénom" /></li>
        </ul>
      </LegalSection>

      <LegalSection title="Hébergement">
        <ul className="flex flex-col gap-1">
          <li>Hébergeur : <Fill value={LEGAL.hebergeur.nom} label="nom de l'hébergeur" /></li>
          <li>Adresse : <Fill value={LEGAL.hebergeur.adresse} label="adresse de l'hébergeur" /></li>
          <li>Téléphone : <Fill value={LEGAL.hebergeur.telephone} label="téléphone de l'hébergeur" /></li>
        </ul>
      </LegalSection>

      <LegalSection title="Propriété intellectuelle">
        <p>
          Les textes, le logo, l'identité graphique et les photos présentés sur ce site appartiennent à {LEGAL.nom} ou
          sont utilisés avec l'autorisation de leurs auteurs. Toute reproduction, totale ou partielle, sans accord écrit
          préalable est interdite.
        </p>
      </LegalSection>

      <LegalSection title="Photos et droit à l'image">
        <p>
          Les photos de la galerie sont prises lors de nos événements. Si vous apparaissez sur une photo et souhaitez
          qu'elle soit retirée, écrivez-nous à <MailLink /> ou via la page <Link to="/contact" className="underline">Contact</Link> :
          nous la retirons dans les meilleurs délais.
        </p>
      </LegalSection>

      <LegalSection title="Liens externes">
        <p>
          Le site contient des liens vers d'autres sites, notamment notre{" "}
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="underline">compte Instagram</a>. {LEGAL.nom}{" "}
          n'est pas responsable du contenu ni des pratiques de ces sites.
        </p>
      </LegalSection>

      <LegalSection title="Données personnelles">
        <p>
          La façon dont nous utilisons vos données est détaillée dans notre{" "}
          <Link to="/confidentialite" className="underline">politique de confidentialité</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
