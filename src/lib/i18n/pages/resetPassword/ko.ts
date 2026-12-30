import type { Dict } from "./en";

const ko: Dict = {
  meta: {
    title: "비밀번호 설정 — BoxOfficeZone",
    description: "BoxOfficeZone 계정 비밀번호를 설정하거나 재설정하세요.",
  },
  header: {
    titlePrefix: "비밀번호",
    titleHighlight: "설정하기",
    subtitle: "계정 보안을 완료하려면 비밀번호를 선택하세요.",
  },
  invalidToken: {
    heading: "링크가 유효하지 않거나 만료되었습니다",
    body: "비밀번호 재설정 링크는 한 시간 후 만료됩니다. 로그인 양식에서 새 링크를 요청해 주세요.",
    button: "홈으로 돌아가기",
  },
  success: {
    heading: "비밀번호가 설정되었습니다!",
    body: "이제 홈페이지에서 새 비밀번호로 로그인할 수 있습니다.",
    button: "홈으로 이동",
  },
  form: {
    newPasswordLabel: "새 비밀번호",
    newPasswordPlaceholder: "8자 이상 입력하세요",
    confirmPasswordLabel: "비밀번호 확인",
    confirmPasswordPlaceholder: "비밀번호를 다시 입력하세요",
    submit: "비밀번호 설정",
    submitting: "비밀번호 설정 중…",
  },
  errors: {
    tooShort: "비밀번호는 8자 이상이어야 합니다.",
    mismatch: "비밀번호가 일치하지 않습니다.",
    resetFailed: "비밀번호를 설정하지 못했습니다. 새 링크를 요청해 주세요.",
    unexpected: "예기치 않은 오류가 발생했습니다. 다시 시도해 주세요.",
  },
};

export default ko;
