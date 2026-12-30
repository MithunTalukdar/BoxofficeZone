import type { Dict } from "./en";

const ja: Dict = {
  meta: {
    title: "パスワードの設定 — BoxOfficeZone",
    description: "BoxOfficeZoneアカウントのパスワードを設定・再設定します。",
  },
  header: {
    titlePrefix: "パスワードを",
    titleHighlight: "設定",
    subtitle: "アカウントの保護を完了するためのパスワードを選択してください。",
  },
  invalidToken: {
    heading: "このリンクは無効か期限切れです",
    body: "パスワード再設定リンクは1時間で無効になります。ログインフォームから新しいリンクをリクエストしてください。",
    button: "ホームに戻る",
  },
  success: {
    heading: "パスワードを設定しました！",
    body: "新しいパスワードでホームページからログインできるようになりました。",
    button: "ホームへ移動",
  },
  form: {
    newPasswordLabel: "新しいパスワード",
    newPasswordPlaceholder: "8文字以上",
    confirmPasswordLabel: "パスワードの確認",
    confirmPasswordPlaceholder: "パスワードを再入力してください",
    submit: "パスワードを設定",
    submitting: "パスワードを設定中…",
  },
  errors: {
    tooShort: "パスワードは8文字以上で入力してください。",
    mismatch: "パスワードが一致しません。",
    resetFailed: "パスワードを設定できませんでした。新しいリンクをリクエストしてください。",
    unexpected: "予期しないエラーが発生しました。もう一度お試しください。",
  },
};

export default ja;
