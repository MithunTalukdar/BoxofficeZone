import type { Dict } from "./en";

const ptBR: Dict = {
  meta: {
    title: "Defina sua senha — BoxOfficeZone",
    description: "Defina ou redefina a senha da sua conta BoxOfficeZone.",
  },
  header: {
    titlePrefix: "Defina sua",
    titleHighlight: "senha",
    subtitle: "Escolha uma senha para concluir a proteção da sua conta.",
  },
  invalidToken: {
    heading: "Este link é inválido ou expirou",
    body: "Os links de redefinição de senha expiram após uma hora. Solicite um novo pelo formulário de login.",
    button: "Voltar à página inicial",
  },
  success: {
    heading: "Senha definida!",
    body: "Agora você já pode entrar com sua nova senha pela página inicial.",
    button: "Ir para a página inicial",
  },
  form: {
    newPasswordLabel: "Nova senha",
    newPasswordPlaceholder: "No mínimo 8 caracteres",
    confirmPasswordLabel: "Confirmar senha",
    confirmPasswordPlaceholder: "Digite a senha novamente",
    submit: "Definir senha",
    submitting: "Definindo senha…",
  },
  errors: {
    tooShort: "A senha deve ter no mínimo 8 caracteres.",
    mismatch: "As senhas não coincidem.",
    resetFailed: "Não foi possível definir sua senha. Solicite um novo link.",
    unexpected: "Ocorreu um erro inesperado. Tente novamente.",
  },
};

export default ptBR;
