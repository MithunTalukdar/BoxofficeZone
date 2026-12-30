import type { Dict } from "./en";

const ru: Dict = {
  meta: {
    title: "Установите пароль — BoxOfficeZone",
    description: "Установите или сбросьте пароль вашей учётной записи BoxOfficeZone.",
  },
  header: {
    titlePrefix: "Установите",
    titleHighlight: "пароль",
    subtitle: "Выберите пароль, чтобы завершить защиту своей учётной записи.",
  },
  invalidToken: {
    heading: "Эта ссылка недействительна или срок её действия истёк",
    body: "Ссылки для сброса пароля действительны в течение часа. Пожалуйста, запросите новую ссылку в форме входа.",
    button: "На главную страницу",
  },
  success: {
    heading: "Пароль установлен!",
    body: "Теперь вы можете войти с новым паролем на главной странице.",
    button: "Перейти на главную",
  },
  form: {
    newPasswordLabel: "Новый пароль",
    newPasswordPlaceholder: "Не менее 8 символов",
    confirmPasswordLabel: "Подтвердите пароль",
    confirmPasswordPlaceholder: "Введите пароль ещё раз",
    submit: "Установить пароль",
    submitting: "Установка пароля…",
  },
  errors: {
    tooShort: "Пароль должен содержать не менее 8 символов.",
    mismatch: "Пароли не совпадают.",
    resetFailed: "Не удалось установить пароль. Пожалуйста, запросите новую ссылку.",
    unexpected: "Произошла непредвиденная ошибка. Пожалуйста, попробуйте ещё раз.",
  },
};

export default ru;
