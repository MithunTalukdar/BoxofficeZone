import type { Dict } from "./en";

const ja: Dict = {
  meta: {
    title: "審査員ダッシュボード — BoxOfficeZone",
    description: "割り当てられた応募作品を確認し、採点を提出しましょう。",
  },
  redirecting: {
    heading: "リダイレクト中…",
    message: "サインアウトされました。ホームにお戻しします。",
    goHome: "ホームへ戻る",
  },
  noAccess: {
    heading: "審査員権限がありません",
    message:
      "このアカウントには審査員権限がありません。誤りだと思われる場合は、招待元の映画祭主催者にお問い合わせください。",
    goHome: "ホームへ戻る",
  },
  loading: "読み込み中…",
  list: {
    heading: "担当作品",
    subheading: "あなたに割り当てられた採点対象の作品です。",
    empty: "まだ割り当てられた作品はありません。",
    scoredLabel: "採点済み",
    notScored: "未採点",
  },
  form: {
    back: "担当作品一覧に戻る",
    synopsis: "あらすじ",
    viewMedia: "プロジェクトのメディアを見る",
    yourScore: "あなたの採点",
    scoreLabel: "スコア(1〜10)",
    feedbackLabel: "フィードバック",
    feedbackPlaceholder: "主催者へのメモ…",
    saving: "保存中…",
    updateScore: "採点を更新",
    submitScore: "採点を送信",
    saveErrorFallback: "採点の保存に失敗しました。",
  },
};

export default ja;
