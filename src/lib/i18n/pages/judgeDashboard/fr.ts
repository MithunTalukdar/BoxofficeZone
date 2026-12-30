import type { Dict } from "./en";

const fr: Dict = {
  meta: {
    title: "Tableau de bord du jury — BoxOfficeZone",
    description: "Consultez les œuvres qui vous sont assignées et attribuez vos notes.",
  },
  redirecting: {
    heading: "Redirection…",
    message: "Vous avez été déconnecté. Nous vous ramenons à l'accueil.",
    goHome: "Retour à l'accueil",
  },
  noAccess: {
    heading: "Aucun accès jury",
    message:
      "Ce compte n'a pas d'accès jury. Si vous pensez qu'il s'agit d'une erreur, contactez l'organisateur du festival qui vous a invité.",
    goHome: "Retour à l'accueil",
  },
  loading: "Chargement…",
  list: {
    heading: "Mes attributions",
    subheading: "Œuvres qui vous sont assignées pour évaluation.",
    empty: "Aucune œuvre ne vous a encore été assignée.",
    scoredLabel: "Notée",
    notScored: "Non notée",
  },
  form: {
    back: "Retour aux attributions",
    synopsis: "Synopsis",
    viewMedia: "Voir le média du projet",
    yourScore: "Votre note",
    scoreLabel: "Note (1–10)",
    feedbackLabel: "Commentaires",
    feedbackPlaceholder: "Notes pour l'organisateur…",
    saving: "Enregistrement…",
    updateScore: "Mettre à jour la note",
    submitScore: "Envoyer la note",
    saveErrorFallback: "Échec de l'enregistrement de la note.",
  },
};

export default fr;
