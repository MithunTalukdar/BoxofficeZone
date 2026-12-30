import type { Dict } from "./en";

const fr: Dict = {
  meta: {
    title: "Définir votre mot de passe — BoxOfficeZone",
    description: "Définissez ou réinitialisez le mot de passe de votre compte BoxOfficeZone.",
  },
  header: {
    titlePrefix: "Définissez votre",
    titleHighlight: "mot de passe",
    subtitle: "Choisissez un mot de passe pour finaliser la sécurisation de votre compte.",
  },
  invalidToken: {
    heading: "Ce lien est invalide ou expiré",
    body: "Les liens de réinitialisation de mot de passe expirent au bout d'une heure. Veuillez en demander un nouveau depuis le formulaire de connexion.",
    button: "Retour à l'accueil",
  },
  success: {
    heading: "Mot de passe défini !",
    body: "Vous pouvez désormais vous connecter avec votre nouveau mot de passe depuis la page d'accueil.",
    button: "Aller à l'accueil",
  },
  form: {
    newPasswordLabel: "Nouveau mot de passe",
    newPasswordPlaceholder: "8 caractères minimum",
    confirmPasswordLabel: "Confirmer le mot de passe",
    confirmPasswordPlaceholder: "Ressaisissez votre mot de passe",
    submit: "Définir le mot de passe",
    submitting: "Définition du mot de passe…",
  },
  errors: {
    tooShort: "Le mot de passe doit contenir au moins 8 caractères.",
    mismatch: "Les mots de passe ne correspondent pas.",
    resetFailed: "Impossible de définir votre mot de passe. Veuillez demander un nouveau lien.",
    unexpected: "Une erreur inattendue s'est produite. Veuillez réessayer.",
  },
};

export default fr;
