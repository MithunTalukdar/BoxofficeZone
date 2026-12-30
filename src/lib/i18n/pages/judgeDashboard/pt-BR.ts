import type { Dict } from "./en";

const ptBR: Dict = {
  meta: {
    title: "Painel do Jurado — BoxOfficeZone",
    description: "Revise as obras atribuídas a você e envie suas notas.",
  },
  redirecting: {
    heading: "Redirecionando…",
    message: "Sua sessão foi encerrada. Estamos levando você de volta para a página inicial.",
    goHome: "Ir para a página inicial",
  },
  noAccess: {
    heading: "Sem acesso de jurado",
    message:
      "Esta conta não tem acesso de jurado. Se você acredita que isso é um engano, entre em contato com o organizador do festival que o convidou.",
    goHome: "Ir para a página inicial",
  },
  loading: "Carregando…",
  list: {
    heading: "Minhas atribuições",
    subheading: "Obras atribuídas a você para avaliação.",
    empty: "Nenhuma obra foi atribuída a você ainda.",
    scoredLabel: "Avaliada",
    notScored: "Não avaliada",
  },
  form: {
    back: "Voltar às atribuições",
    synopsis: "Sinopse",
    viewMedia: "Ver mídia do projeto",
    yourScore: "Sua nota",
    scoreLabel: "Nota (1–10)",
    feedbackLabel: "Feedback",
    feedbackPlaceholder: "Anotações para o organizador…",
    saving: "Salvando…",
    updateScore: "Atualizar nota",
    submitScore: "Enviar nota",
    saveErrorFallback: "Não foi possível salvar a nota.",
  },
};

export default ptBR;
