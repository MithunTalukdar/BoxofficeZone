import type { Dict } from "./en";

const tr: Dict = {
  hero: {
    badge: "Görünürlük & Büyüme Platformu",
    words: ["BoxOfficeZone", "ile", "Büyüyün."],
    paragraph:
      "Festival organizatörlerinin ve yaratıcıların daha geniş kitlelere ulaşmasına, tanınırlık kazanmasına ve ekosistem içinde daha hızlı büyümesine yardımcı olmak için tasarlanmış güçlü görünürlük ve tanıtım araçları.",
    ctaPrimary: "Pazarlama Araçlarını Keşfedin",
    ctaSecondary: "Görünürlüğünüzü Artırın",
    dashboard: {
      label: "Canlı Kontrol Paneli",
      badge: "İlgi Odağı Aktif",
      metrics: [
        { label: "Ulaşılan İzleyici", delta: "+%12" },
        { label: "Profil Görüntülenmesi", delta: "+%8" },
        { label: "Ana Sayfa Sıralaması", delta: "İlk 5" },
      ],
      today: "bugün",
      trendLabel: "Görünürlük Trendi",
      trendChange: "Bu ay +%96",
      placements: [
        { label: "Ana Sayfa — Öne Çıkan", pos: "#1" },
        { label: "İlgi Odağı Bölümü", pos: "Aktif" },
        { label: "Keşif Akışı", pos: "İlk 3" },
        { label: "Trend Yaratıcılar", pos: "#7" },
      ],
    },
  },
  platformMap: {
    badge: "Platform Yerleşimi",
    headingLine1: "Platform İçinde",
    headingLine2: "Nerede Göründüğünüz",
    hotspots: [
      { label: "Ana Sayfa Kahraman Alanı", desc: "Sayfanın en üstünde öne çıkan yerleşim — her ziyaretçinin ilk gördüğü şey." },
      { label: "İlgi Odağı Bölümü", desc: "Keşif merkezinde giriş yapmış kullanıcılara gösterilen özel ilgi odağı kartları." },
      { label: "Öne Çıkanlar Karuseli", desc: "Site genelinde görünen, seçkin festivaller ve yaratıcıların yer aldığı yatay karusel." },
      { label: "Trend Akışı", desc: "Etkinlik artışına dayalı olarak algoritmik biçimde trend/keşif listelerinde öne çıkarılır." },
      { label: "Arama Önceliği", desc: "Arama sonuçlarında ve filtrelenmiş kategori sayfalarında öncelikli konum." },
    ],
    mock: {
      nav: ["Keşfet", "Başvur", "Organizatörler", "Yaratıcılar"],
      featured: "ÖNE ÇIKAN",
      spotlightCol: "İlgi Odağı",
      featuredCol: "Öne Çıkan",
      top: "İLK SIRA",
      trending: "Trend",
      searchPriority: "Arama Önceliği",
    },
  },
  featureExplorer: {
    badge: "Pazarlama Araçları",
    heading: "Tanıtım Araç Setiniz",
    tabs: [
      {
        label: "İlgi Odağı",
        headline: "İlgi Odağına Girin",
        body: "İlgi odağı yerleşimi, festival veya yaratıcı profilinizi platformdaki en görsel olarak öne çıkan konuma yerleştirir. Aktif katılımcılara ayrılan ilgi odağı özellikleri, platformun en aktif kullanıcılarından doğrudan etkileşim sağlar.",
        bullets: ["Sayfanın en üst kısmında yerleşim", "Titreşimli vurgulama animasyonu", "Standart listelemelere göre öncelik", "Tüm gezinen kullanıcılara görünür"],
      },
      {
        label: "Ana Sayfa",
        headline: "Ana Sayfaya Hakim Olun",
        body: "Ana sayfa öne çıkarma, sizi Box Office Zone'un en çok ziyaret edilen sayfasına doğrudan yerleştirir. Her ziyaretçi — film yapımcısı, izleyici veya sektör temsilcisi — festivalinizi veya profilinizi ilk önce görür.",
        bullets: ["İlk izlenim alanı", "Dönen kahraman banner konumu", "Tam genişlikte görsel kart", "Platform genelinde en yüksek erişim"],
      },
      {
        label: "Sponsorlu",
        headline: "Sponsorlukla Güçlendirin",
        body: "Sponsorlu görünürlük, listelemenize tanıtım rozeti kazandırır ve ilgili tüm bölümlerde — keşif akışları, arama sonuçları, kategori sayfaları ve öne çıkanlar karusellerinde — öncelikli yerleşim sağlar.",
        bullets: ["Tanıtım rozeti", "Platformlar arası yerleşim", "Keşif akışında öncelik", "Kategori sayfasında öne çıkma"],
      },
      {
        label: "Keşif",
        headline: "Keşfedilin",
        body: "Keşif algoritması, gezinen kullanıcılara en alakalı ve aktif listelemeleri öne çıkarır. Pazarlama araçları, profilinize kişiselleştirilmiş öneri akışlarında daha üst sıralarda ve daha sık görünmesi için gereken sinyalleri verir.",
        bullets: ["Algoritmik sıralama desteği", "Kişiselleştirilmiş öneriler", "Kategoriye özel öne çıkarma", "Etkinliğe dayalı yerleşim"],
      },
      {
        label: "Doğrulanmış",
        headline: "Geniş Ölçekte Güven Oluşturun",
        body: "Doğrulama bir görünürlük çarpanıdır. Listelemenizdeki doğrulanmış rozet, her temas noktasında profesyonel güvenilirliği işaret eder — daha yüksek başvuru oranları, daha fazla izleyici güveni ve daha iyi etkileşim sağlar.",
        bullets: ["Platform genelinde doğrulanmış rozet", "Tüm listelemelerde güven sinyali", "Küratörlük kararlarında öncelik", "Gelişmiş güvenilirlik işaretleri"],
      },
    ],
    visuals: {
      spotlightActiveBadge: "İLGİ ODAĞI AKTİF",
      spotlightCardTitle: "World Cinema Festival 2026",
      spotlightCardSubtitle: "Uluslararası · Uzun Metraj Filmler",
      spotlightBadge: "İLGİ ODAĞI",
      spotlightStats: [
        { value: "248", label: "Başvuru" },
        { value: "62", label: "Ülke" },
        { value: "İlk 10", label: "Sıralama" },
      ],
      homepageBadge: "ANA SAYFA",
      sponsoredNames: ["World Cinema Festival", "Indie Shorts Open", "Documentary Lab"],
      sponsoredBadge: "SPONSORLU",
      sponsoredDesc: "Uluslararası · Açık",
      discoverySignals: "Keşif Sinyalleri",
      discoveryBars: [
        { label: "Alaka Puanı", val: 94 },
        { label: "Etkinlik Desteği", val: 88 },
        { label: "Etkileşim Oranı", val: 79 },
        { label: "Platform Sıralaması", val: 96 },
      ],
      verifiedTitle: "Doğrulanmış Organizatör",
      verifiedSubtitle: "Box Office Zone Onaylı",
      verifiedTags: ["Güvenilir", "Profesyonel", "Onaylı"],
    },
  },
  impact: {
    badge: "Gerçek Etki",
    headingLine1: "Pazarlamanın Gerçekte",
    headingLine2: "Neyi Değiştirdiği",
    subtext: "Box Office Zone'da standart bir listeleme ile aktif bir pazarlama varlığı arasındaki fark.",
    colWithout: "Olmadan",
    colWith: "BOZ ile",
    rows: ["Profil Görünürlüğü", "Keşif Erişimi", "Başvuru Hacmi", "İzleyici Etkileşimi", "Arama Konumu"],
    footer: "Platformda aktif pazarlama aracı kullanımından elde edilen temsili sonuçlar.",
  },
  membership: {
    badge: "Üyelik Seviyeleri",
    headingLine1: "Her Seviyede Daha Fazla",
    headingLine2: "Erişim Kazanın",
    reachLabel: "Platform Erişimi",
    tiers: [
      {
        name: "Standart",
        tag: "Giriş",
        tools: ["Genel listeleme", "Temel keşif", "Profil sayfası"],
        locked: ["İlgi Odağı", "Ana Sayfa", "Sponsorlu", "Doğrulanmış", "Öncelik"],
      },
      {
        name: "Pro",
        tag: "Büyüme",
        tools: ["İlgi odağı erişimi", "Öncelikli keşif", "Gelişmiş erişim", "Gelişmiş analitik"],
        locked: ["Ana sayfa kahraman alanı", "Sponsorlu rozet", "Doğrulanmış rozet"],
      },
      {
        name: "Premium",
        tag: "Maksimum",
        tools: ["Ana sayfada öne çıkarma", "Sponsorlu yerleşim", "Doğrulanmış rozet", "Maksimum erişim", "Tüm araçlar açık"],
        locked: [],
      },
    ],
    footer: "Üyelik ayrıntıları ve fiyatlandırması kontrol panelinizde özel olarak yönetilir.",
  },
  broadcast: {
    eyebrow: "İzleyici Erişimi",
    headingLine1: "Tek Platform.",
    headingLine2: "Sınırsız Erişim.",
    paragraph:
      "Box Office Zone'da etkinleştirdiğiniz her pazarlama aracı, festival veya yaratıcı profilinizi platform genelinde dışarıya taşır — film yapımcılarına, izleyicilere, sektör profesyonellerine ve eleştirmenlere aynı anda ulaşır.",
    stats: [
      { label: "Ortalama görünürlük artışı" },
      { label: "Aktif platform kullanıcısı" },
      { label: "Pro seviyesiyle erişim" },
      { label: "Başvuru hacmi artışı" },
    ],
    audiences: ["Film Yapımcıları", "İzleyiciler", "Yönetmenler", "Yapımcılar", "Film Eleştirmenleri", "Sektör Profesyonelleri"],
    center: { title: "FESTİVALİNİZ", subtitle: "veya Yaratıcı Profiliniz" },
  },
  finalCta: {
    eyebrow: "Büyümeye Hazır mısınız?",
    headingLine1: "Görünün.",
    headingLine2: "Daha Fazlasına Ulaşın.",
    headingLine3: "Daha Hızlı Büyüyün.",
    paragraph:
      "Box Office Zone, festival organizatörlerine ve yaratıcılara film ve sanat sektöründeki en güçlü görünürlük ekosistemini sunar.",
    list: ["Ana Sayfada Öne Çıkarma", "İlgi Odağı Yerleşimi", "Sponsorlu Görünürlük", "Doğrulanmış Varlık", "Keşif Desteği"],
    ctaPrimary: "Varlığınızı Güçlendirin",
    ctaSecondary: "Görünürlük Araçlarını Keşfedin",
  },
};

export default tr;
