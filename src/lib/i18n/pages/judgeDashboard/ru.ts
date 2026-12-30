import type { Dict } from "./en";

const ru: Dict = {
  meta: {
    title: "Панель судьи — BoxOfficeZone",
    description: "Просматривайте назначенные вам заявки и выставляйте оценки.",
  },
  redirecting: {
    heading: "Перенаправление…",
    message: "Вы вышли из системы. Возвращаем вас на главную страницу.",
    goHome: "На главную",
  },
  noAccess: {
    heading: "Нет доступа судьи",
    message:
      "У этого аккаунта нет доступа судьи. Если вы считаете, что это ошибка, свяжитесь с организатором фестиваля, который вас пригласил.",
    goHome: "На главную",
  },
  loading: "Загрузка…",
  list: {
    heading: "Мои назначения",
    subheading: "Заявки, назначенные вам для оценки.",
    empty: "Вам пока не назначено ни одной заявки.",
    scoredLabel: "Оценено",
    notScored: "Не оценено",
  },
  form: {
    back: "Назад к назначениям",
    synopsis: "Синопсис",
    viewMedia: "Просмотреть материалы проекта",
    yourScore: "Ваша оценка",
    scoreLabel: "Оценка (1–10)",
    feedbackLabel: "Отзыв",
    feedbackPlaceholder: "Заметки для организатора…",
    saving: "Сохранение…",
    updateScore: "Обновить оценку",
    submitScore: "Отправить оценку",
    saveErrorFallback: "Не удалось сохранить оценку.",
  },
};

export default ru;
