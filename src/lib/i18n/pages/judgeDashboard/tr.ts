import type { Dict } from "./en";

const tr: Dict = {
  meta: {
    title: "Jüri Paneli — BoxOfficeZone",
    description: "Size atanan başvuruları inceleyin ve puanlarınızı gönderin.",
  },
  redirecting: {
    heading: "Yönlendiriliyor…",
    message: "Oturumunuz kapatıldı. Sizi ana sayfaya geri götürüyoruz.",
    goHome: "Ana Sayfaya Dön",
  },
  noAccess: {
    heading: "Jüri Erişimi Yok",
    message:
      "Bu hesabın jüri erişimi yok. Bunun bir hata olduğunu düşünüyorsanız sizi davet eden festival organizatörüyle iletişime geçin.",
    goHome: "Ana Sayfaya Dön",
  },
  loading: "Yükleniyor…",
  list: {
    heading: "Görevlerim",
    subheading: "Puanlamanız için size atanan başvurular.",
    empty: "Henüz size atanmış bir başvuru yok.",
    scoredLabel: "Puanlandı",
    notScored: "Puanlanmadı",
  },
  form: {
    back: "Görevlere Dön",
    synopsis: "Özet",
    viewMedia: "Proje Medyasını Görüntüle",
    yourScore: "Puanınız",
    scoreLabel: "Puan (1–10)",
    feedbackLabel: "Geri Bildirim",
    feedbackPlaceholder: "Organizatör için notlar…",
    saving: "Kaydediliyor…",
    updateScore: "Puanı Güncelle",
    submitScore: "Puanı Gönder",
    saveErrorFallback: "Puan kaydedilemedi.",
  },
};

export default tr;
