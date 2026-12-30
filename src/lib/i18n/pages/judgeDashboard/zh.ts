import type { Dict } from "./en";

const zh: Dict = {
  meta: {
    title: "评委面板 — BoxOfficeZone",
    description: "查看分配给你的参赛作品并提交评分。",
  },
  redirecting: {
    heading: "正在跳转…",
    message: "您已退出登录，正在带您返回首页。",
    goHome: "返回首页",
  },
  noAccess: {
    heading: "无评委权限",
    message: "此账号没有评委权限。如果您认为这是误判,请联系邀请您的电影节主办方。",
    goHome: "返回首页",
  },
  loading: "加载中…",
  list: {
    heading: "我的分配任务",
    subheading: "分配给你评分的参赛作品。",
    empty: "目前还没有分配给你的参赛作品。",
    scoredLabel: "已评分",
    notScored: "未评分",
  },
  form: {
    back: "返回分配列表",
    synopsis: "简介",
    viewMedia: "查看项目媒体",
    yourScore: "你的评分",
    scoreLabel: "评分(1–10)",
    feedbackLabel: "反馈",
    feedbackPlaceholder: "写给主办方的备注…",
    saving: "保存中…",
    updateScore: "更新评分",
    submitScore: "提交评分",
    saveErrorFallback: "评分保存失败。",
  },
};

export default zh;
