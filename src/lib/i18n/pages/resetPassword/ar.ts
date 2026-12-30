import type { Dict } from "./en";

const ar: Dict = {
  meta: {
    title: "تعيين كلمة المرور — BoxOfficeZone",
    description: "قم بتعيين كلمة مرور حسابك في BoxOfficeZone أو إعادة تعيينها.",
  },
  header: {
    titlePrefix: "قم بتعيين",
    titleHighlight: "كلمة المرور",
    subtitle: "اختر كلمة مرور لإتمام تأمين حسابك.",
  },
  invalidToken: {
    heading: "هذا الرابط غير صالح أو منتهي الصلاحية",
    body: "تنتهي صلاحية روابط إعادة تعيين كلمة المرور بعد ساعة واحدة. يرجى طلب رابط جديد من نموذج تسجيل الدخول.",
    button: "العودة إلى الصفحة الرئيسية",
  },
  success: {
    heading: "تم تعيين كلمة المرور!",
    body: "يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة من الصفحة الرئيسية.",
    button: "الانتقال إلى الصفحة الرئيسية",
  },
  form: {
    newPasswordLabel: "كلمة المرور الجديدة",
    newPasswordPlaceholder: "٨ أحرف على الأقل",
    confirmPasswordLabel: "تأكيد كلمة المرور",
    confirmPasswordPlaceholder: "أعد إدخال كلمة المرور",
    submit: "تعيين كلمة المرور",
    submitting: "جارٍ تعيين كلمة المرور…",
  },
  errors: {
    tooShort: "يجب أن تتكون كلمة المرور من ٨ أحرف على الأقل.",
    mismatch: "كلمتا المرور غير متطابقتين.",
    resetFailed: "تعذّر تعيين كلمة المرور. يرجى طلب رابط جديد.",
    unexpected: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.",
  },
};

export default ar;
