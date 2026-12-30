import type { Dict } from "./en";

const ko: Dict = {
  meta: {
    title: "심사위원 대시보드 — BoxOfficeZone",
    description: "배정된 출품작을 검토하고 점수를 제출하세요.",
  },
  redirecting: {
    heading: "이동 중…",
    message: "로그아웃되었습니다. 홈으로 이동합니다.",
    goHome: "홈으로 이동",
  },
  noAccess: {
    heading: "심사 권한 없음",
    message: "이 계정에는 심사 권한이 없습니다. 오류라고 생각되시면 초대해 주신 영화제 주최자에게 문의해 주세요.",
    goHome: "홈으로 이동",
  },
  loading: "불러오는 중…",
  list: {
    heading: "내 배정작",
    subheading: "심사를 위해 배정된 출품작입니다.",
    empty: "아직 배정된 출품작이 없습니다.",
    scoredLabel: "심사 완료",
    notScored: "미심사",
  },
  form: {
    back: "배정작 목록으로",
    synopsis: "시놉시스",
    viewMedia: "프로젝트 미디어 보기",
    yourScore: "내 점수",
    scoreLabel: "점수 (1–10)",
    feedbackLabel: "피드백",
    feedbackPlaceholder: "주최자에게 남길 메모…",
    saving: "저장 중…",
    updateScore: "점수 수정",
    submitScore: "점수 제출",
    saveErrorFallback: "점수를 저장하지 못했습니다.",
  },
};

export default ko;
