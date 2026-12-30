import type { Dict } from "./en";

const zh: Dict = {
  meta: {
    title: "设置密码 — BoxOfficeZone",
    description: "设置或重置您的 BoxOfficeZone 账户密码。",
  },
  header: {
    titlePrefix: "设置您的",
    titleHighlight: "密码",
    subtitle: "选择一个密码以完成账户安全设置。",
  },
  invalidToken: {
    heading: "该链接无效或已过期",
    body: "密码重置链接一小时后失效。请在登录表单中重新申请一个新链接。",
    button: "返回首页",
  },
  success: {
    heading: "密码设置成功！",
    body: "您现在可以在首页使用新密码登录。",
    button: "前往首页",
  },
  form: {
    newPasswordLabel: "新密码",
    newPasswordPlaceholder: "至少 8 个字符",
    confirmPasswordLabel: "确认密码",
    confirmPasswordPlaceholder: "请再次输入密码",
    submit: "设置密码",
    submitting: "正在设置密码…",
  },
  errors: {
    tooShort: "密码长度至少为 8 个字符。",
    mismatch: "两次输入的密码不一致。",
    resetFailed: "无法设置您的密码，请重新申请一个链接。",
    unexpected: "发生意外错误，请重试。",
  },
};

export default zh;
