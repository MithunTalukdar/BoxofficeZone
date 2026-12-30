import type { Dict } from "./en";

const es: Dict = {
  meta: {
    title: "Establece tu contraseña — BoxOfficeZone",
    description: "Establece o restablece la contraseña de tu cuenta de BoxOfficeZone.",
  },
  header: {
    titlePrefix: "Establece tu",
    titleHighlight: "contraseña",
    subtitle: "Elige una contraseña para terminar de proteger tu cuenta.",
  },
  invalidToken: {
    heading: "Este enlace no es válido o ha caducado",
    body: "Los enlaces para restablecer la contraseña caducan al cabo de una hora. Solicita uno nuevo desde el formulario de inicio de sesión.",
    button: "Volver al inicio",
  },
  success: {
    heading: "¡Contraseña establecida!",
    body: "Ya puedes iniciar sesión con tu nueva contraseña desde la página de inicio.",
    button: "Ir al inicio",
  },
  form: {
    newPasswordLabel: "Nueva contraseña",
    newPasswordPlaceholder: "Al menos 8 caracteres",
    confirmPasswordLabel: "Confirmar contraseña",
    confirmPasswordPlaceholder: "Vuelve a escribir tu contraseña",
    submit: "Establecer contraseña",
    submitting: "Estableciendo contraseña…",
  },
  errors: {
    tooShort: "La contraseña debe tener al menos 8 caracteres.",
    mismatch: "Las contraseñas no coinciden.",
    resetFailed: "No se pudo establecer tu contraseña. Solicita un nuevo enlace.",
    unexpected: "Se produjo un error inesperado. Inténtalo de nuevo.",
  },
};

export default es;
