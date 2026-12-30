import type { Dict } from "./en";

const ar: Dict = {
  meta: {
    title: "لوحة تحكم المحكّم — BoxOfficeZone",
    description: "راجع الأعمال المسندة إليك وأرسل تقييماتك.",
  },
  redirecting: {
    heading: "جارٍ إعادة التوجيه…",
    message: "تم تسجيل خروجك. سنعيدك إلى الصفحة الرئيسية.",
    goHome: "العودة للرئيسية",
  },
  noAccess: {
    heading: "لا توجد صلاحية تحكيم",
    message:
      "لا يملك هذا الحساب صلاحية التحكيم. إذا كنت تعتقد أن هذا خطأ، يرجى التواصل مع منظّم المهرجان الذي دعاك.",
    goHome: "العودة للرئيسية",
  },
  loading: "جارٍ التحميل…",
  list: {
    heading: "مهامي",
    subheading: "الأعمال المسندة إليك للتقييم.",
    empty: "لم يتم إسناد أي أعمال إليك حتى الآن.",
    scoredLabel: "تم التقييم",
    notScored: "لم يُقيَّم",
  },
  form: {
    back: "العودة إلى المهام",
    synopsis: "الملخص",
    viewMedia: "عرض وسائط المشروع",
    yourScore: "تقييمك",
    scoreLabel: "التقييم (1–10)",
    feedbackLabel: "الملاحظات",
    feedbackPlaceholder: "ملاحظات للمنظّم…",
    saving: "جارٍ الحفظ…",
    updateScore: "تحديث التقييم",
    submitScore: "إرسال التقييم",
    saveErrorFallback: "تعذّر حفظ التقييم.",
  },
};

export default ar;
