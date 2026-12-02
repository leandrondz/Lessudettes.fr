// Informations légales affichées dans les pages Mentions légales, Confidentialité et Conditions générales.
// Tant qu'un champ est vide (""), la page affiche un repère jaune « À compléter ».
// ⚠️ Faites relire ces pages par une personne compétente (juriste, fédération, CCI…) avant la mise en ligne.

export const LEGAL = {
  nom: "Les Sudettes",
  // Ex. : "Association loi 1901 déclarée à la préfecture des Bouches-du-Rhône"
  forme: "",
  // Numéro RNA (W13…) et/ou SIRET
  identifiant: "",
  // Adresse du siège (adresse postale de l'association)
  adresse: "",
  email: "contact@lessudettes.fr",
  // Nom de la personne responsable de la publication (souvent la présidente de l'asso)
  directricePublication: "",

  hebergeur: {
    nom: "", // Ex. : "OVHcloud", "Vercel Inc.", "o2switch"…
    adresse: "",
    telephone: "",
  },
  // Service qui envoie les emails du site (Brevo, OVH, Gmail…)
  serviceEmail: "",

  // Ex. : "TVA non applicable, article 293 B du CGI" ou "Prix TTC"
  mentionTva: "",

  // Conditions d'annulation par la participante, en une ou deux phrases.
  // Ex. : "Remboursement intégral jusqu'à 7 jours avant l'événement ; aucun remboursement ensuite, mais la place peut être cédée à une autre personne."
  annulation: "",

  // Âge minimum pour participer. Ex. : "18 ans" ou "16 ans, avec autorisation parentale pour les mineures"
  ageMinimum: "",

  // Médiateur de la consommation (obligatoire si vous vendez à des particuliers en tant que professionnel). Nom + site web.
  mediateur: "",

  miseAJour: "2 décembre 2026",
};
