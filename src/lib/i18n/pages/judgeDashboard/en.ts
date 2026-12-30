const en = {
  meta: {
    title: "Judge Dashboard — BoxOfficeZone",
    description: "Review your assigned submissions and submit scores.",
  },
  redirecting: {
    heading: "Redirecting…",
    message: "You've been signed out. Taking you back home.",
    goHome: "Go Home",
  },
  noAccess: {
    heading: "No Judge Access",
    message:
      "This account doesn't have judge access. If you believe this is a mistake, contact the festival organizer who invited you.",
    goHome: "Go Home",
  },
  loading: "Loading…",
  list: {
    heading: "My Assignments",
    subheading: "Submissions assigned to you for scoring.",
    empty: "No submissions have been assigned to you yet.",
    scoredLabel: "Scored",
    notScored: "Not Scored",
  },
  form: {
    back: "Back to Assignments",
    synopsis: "Synopsis",
    viewMedia: "View Project Media",
    yourScore: "Your Score",
    scoreLabel: "Score (1–10)",
    feedbackLabel: "Feedback",
    feedbackPlaceholder: "Notes for the organizer…",
    saving: "Saving…",
    updateScore: "Update Score",
    submitScore: "Submit Score",
    saveErrorFallback: "Failed to save score.",
  },
};

export type Dict = typeof en;
export default en;
