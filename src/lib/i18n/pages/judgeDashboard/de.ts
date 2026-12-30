import type { Dict } from "./en";

const de: Dict = {
  meta: {
    title: "Jury-Dashboard — BoxOfficeZone",
    description: "Sehen Sie sich Ihre zugewiesenen Einreichungen an und vergeben Sie Bewertungen.",
  },
  redirecting: {
    heading: "Weiterleitung…",
    message: "Sie wurden abgemeldet. Wir bringen Sie zurück zur Startseite.",
    goHome: "Zur Startseite",
  },
  noAccess: {
    heading: "Kein Jury-Zugang",
    message:
      "Dieses Konto hat keinen Jury-Zugang. Wenn Sie glauben, dass dies ein Fehler ist, wenden Sie sich an den Festivalveranstalter, der Sie eingeladen hat.",
    goHome: "Zur Startseite",
  },
  loading: "Wird geladen…",
  list: {
    heading: "Meine Zuweisungen",
    subheading: "Einreichungen, die Ihnen zur Bewertung zugewiesen wurden.",
    empty: "Ihnen wurden noch keine Einreichungen zugewiesen.",
    scoredLabel: "Bewertet",
    notScored: "Nicht bewertet",
  },
  form: {
    back: "Zurück zu den Zuweisungen",
    synopsis: "Inhaltsangabe",
    viewMedia: "Projektmedien ansehen",
    yourScore: "Ihre Bewertung",
    scoreLabel: "Bewertung (1–10)",
    feedbackLabel: "Feedback",
    feedbackPlaceholder: "Notizen für den Veranstalter…",
    saving: "Wird gespeichert…",
    updateScore: "Bewertung aktualisieren",
    submitScore: "Bewertung absenden",
    saveErrorFallback: "Bewertung konnte nicht gespeichert werden.",
  },
};

export default de;
