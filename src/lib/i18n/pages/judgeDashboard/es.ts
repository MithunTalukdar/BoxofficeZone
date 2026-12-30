import type { Dict } from "./en";

const es: Dict = {
  meta: {
    title: "Panel del jurado — BoxOfficeZone",
    description: "Revisa las obras que se te han asignado y envía tus puntuaciones.",
  },
  redirecting: {
    heading: "Redirigiendo…",
    message: "Se ha cerrado tu sesión. Te llevamos de vuelta al inicio.",
    goHome: "Ir al inicio",
  },
  noAccess: {
    heading: "Sin acceso de jurado",
    message:
      "Esta cuenta no tiene acceso de jurado. Si crees que se trata de un error, contacta con el organizador del festival que te invitó.",
    goHome: "Ir al inicio",
  },
  loading: "Cargando…",
  list: {
    heading: "Mis asignaciones",
    subheading: "Obras que se te han asignado para evaluar.",
    empty: "Todavía no se te ha asignado ninguna obra.",
    scoredLabel: "Puntuada",
    notScored: "Sin puntuar",
  },
  form: {
    back: "Volver a las asignaciones",
    synopsis: "Sinopsis",
    viewMedia: "Ver material del proyecto",
    yourScore: "Tu puntuación",
    scoreLabel: "Puntuación (1–10)",
    feedbackLabel: "Comentarios",
    feedbackPlaceholder: "Notas para el organizador…",
    saving: "Guardando…",
    updateScore: "Actualizar puntuación",
    submitScore: "Enviar puntuación",
    saveErrorFallback: "No se pudo guardar la puntuación.",
  },
};

export default es;
