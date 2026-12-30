import type { Dict } from "./en";

const tr: Dict = {
  meta: {
    title: "Şifrenizi Belirleyin — BoxOfficeZone",
    description: "BoxOfficeZone hesap şifrenizi belirleyin veya sıfırlayın.",
  },
  header: {
    titlePrefix: "Şifrenizi",
    titleHighlight: "Belirleyin",
    subtitle: "Hesabınızın güvenliğini tamamlamak için bir şifre seçin.",
  },
  invalidToken: {
    heading: "Bu bağlantı geçersiz veya süresi dolmuş",
    body: "Şifre sıfırlama bağlantıları bir saat sonra geçersiz olur. Lütfen giriş formundan yeni bir bağlantı isteyin.",
    button: "Ana Sayfaya Dön",
  },
  success: {
    heading: "Şifre belirlendi!",
    body: "Artık ana sayfadan yeni şifrenizle giriş yapabilirsiniz.",
    button: "Ana Sayfaya Git",
  },
  form: {
    newPasswordLabel: "Yeni Şifre",
    newPasswordPlaceholder: "En az 8 karakter",
    confirmPasswordLabel: "Şifreyi Onayla",
    confirmPasswordPlaceholder: "Şifrenizi yeniden girin",
    submit: "Şifreyi Belirle",
    submitting: "Şifre belirleniyor…",
  },
  errors: {
    tooShort: "Şifre en az 8 karakter olmalıdır.",
    mismatch: "Şifreler eşleşmiyor.",
    resetFailed: "Şifreniz belirlenemedi. Lütfen yeni bir bağlantı isteyin.",
    unexpected: "Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.",
  },
};

export default tr;
