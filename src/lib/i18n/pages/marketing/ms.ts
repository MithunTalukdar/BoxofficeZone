import type { Dict } from "./en";

const ms: Dict = {
  hero: {
    badge: "Platform Keterlihatan & Pertumbuhan",
    words: ["Berkembang", "Bersama", "BoxOfficeZone."],
    paragraph:
      "Alat keterlihatan dan promosi yang berkuasa direka untuk membantu penganjur festival dan pencipta mencapai penonton yang lebih ramai, memperoleh pengiktirafan, dan berkembang lebih pantas dalam ekosistem ini.",
    ctaPrimary: "Terokai Alat Pemasaran",
    ctaSecondary: "Tingkatkan Keterlihatan Anda",
    dashboard: {
      label: "Papan Pemuka Langsung",
      badge: "Sorotan Aktif",
      metrics: [
        { label: "Penonton Dicapai", delta: "+12%" },
        { label: "Paparan Profil", delta: "+8%" },
        { label: "Kedudukan Halaman Utama", delta: "Top 5" },
      ],
      today: "hari ini",
      trendLabel: "Trend Keterlihatan",
      trendChange: "+96% bulan ini",
      placements: [
        { label: "Halaman Utama — Pilihan", pos: "#1" },
        { label: "Bahagian Sorotan", pos: "Aktif" },
        { label: "Suapan Penemuan", pos: "Top 3" },
        { label: "Pencipta Sedang Tular", pos: "#7" },
      ],
    },
  },
  platformMap: {
    badge: "Penempatan Platform",
    headingLine1: "Di Mana Anda Muncul",
    headingLine2: "Dalam Platform",
    hotspots: [
      { label: "Hero Halaman Utama", desc: "Penempatan pilihan di atas halaman — perkara pertama yang dilihat setiap pelawat." },
      { label: "Bahagian Sorotan", desc: "Kad sorotan khusus yang dipaparkan kepada pengguna yang log masuk di hab penemuan." },
      { label: "Karusel Pilihan", desc: "Karusel mendatar bagi festival dan pencipta pilihan, kelihatan di seluruh laman." },
      { label: "Suapan Tular", desc: "Diketengahkan secara algoritma dalam senarai tular/penemuan berdasarkan peningkatan aktiviti." },
      { label: "Keutamaan Carian", desc: "Kedudukan keutamaan dalam hasil carian dan halaman kategori bertapis." },
    ],
    mock: {
      nav: ["Temui", "Hantar", "Penganjur", "Pencipta"],
      featured: "PILIHAN",
      spotlightCol: "Sorotan",
      featuredCol: "Pilihan",
      top: "TERATAS",
      trending: "Sedang Tular",
      searchPriority: "Keutamaan Carian",
    },
  },
  featureExplorer: {
    badge: "Alat Pemasaran",
    heading: "Kit Promosi Anda",
    tabs: [
      {
        label: "Sorotan",
        headline: "Melangkah ke Sorotan",
        body: "Penempatan sorotan meletakkan profil festival atau pencipta anda di kedudukan paling menonjol secara visual di platform. Dikhaskan untuk peserta aktif, ciri sorotan memacu penglibatan langsung daripada pengguna paling aktif platform.",
        bullets: ["Penempatan di atas lipatan", "Animasi sorotan berdenyut", "Keutamaan berbanding senarai standard", "Kelihatan kepada semua pengguna yang melayari"],
      },
      {
        label: "Halaman Utama",
        headline: "Miliki Halaman Utama",
        body: "Kehadiran halaman utama meletakkan anda terus di halaman paling dilawati Box Office Zone. Setiap pelawat — pembuat filem, penonton, atau kenalan industri — melihat festival atau profil anda dahulu.",
        bullets: ["Ruang kesan pertama", "Kedudukan banner hero berputar", "Kad visual lebar penuh", "Capaian tertinggi seluruh platform"],
      },
      {
        label: "Ditaja",
        headline: "Perkukuh Dengan Penajaan",
        body: "Keterlihatan tajaan memberikan senarai anda reben promosi dan memastikan penempatan keutamaan di semua bahagian berkaitan — suapan penemuan, hasil carian, halaman kategori, dan karusel pilihan.",
        bullets: ["Lencana reben promosi", "Penempatan merentas platform", "Keutamaan suapan penemuan", "Ketonjolan halaman kategori"],
      },
      {
        label: "Penemuan",
        headline: "Ditemui",
        body: "Algoritma penemuan mengetengahkan senarai paling relevan dan aktif kepada pengguna yang melayari. Alat pemasaran memberikan profil anda isyarat yang diperlukan untuk kedudukan lebih tinggi dan muncul lebih kerap dalam suapan cadangan diperibadikan.",
        bullets: ["Peningkatan kedudukan algoritma", "Cadangan diperibadikan", "Ketonjolan khusus kategori", "Penempatan mengikut aktiviti"],
      },
      {
        label: "Disahkan",
        headline: "Bina Kepercayaan Secara Besar-besaran",
        body: "Pengesahan ialah pengganda keterlihatan. Lencana disahkan pada senarai anda menandakan kredibiliti profesional di setiap titik sentuh — memacu kadar penyertaan lebih tinggi, kepercayaan penonton lebih besar, dan penglibatan lebih baik.",
        bullets: ["Lencana disahkan seluruh platform", "Isyarat kepercayaan pada semua senarai", "Keutamaan dalam keputusan kurasi", "Penanda kredibiliti dipertingkat"],
      },
    ],
    visuals: {
      spotlightActiveBadge: "SOROTAN AKTIF",
      spotlightCardTitle: "World Cinema Festival 2026",
      spotlightCardSubtitle: "Antarabangsa · Filem Penuh",
      spotlightBadge: "SOROTAN",
      spotlightStats: [
        { value: "248", label: "Penyertaan" },
        { value: "62", label: "Negara" },
        { value: "Top 10", label: "Kedudukan" },
      ],
      homepageBadge: "HALAMAN UTAMA",
      sponsoredNames: ["World Cinema Festival", "Indie Shorts Open", "Documentary Lab"],
      sponsoredBadge: "DITAJA",
      sponsoredDesc: "Antarabangsa · Terbuka",
      discoverySignals: "Isyarat Penemuan",
      discoveryBars: [
        { label: "Skor Relevans", val: 94 },
        { label: "Peningkatan Aktiviti", val: 88 },
        { label: "Kadar Penglibatan", val: 79 },
        { label: "Kedudukan Platform", val: 96 },
      ],
      verifiedTitle: "Penganjur Disahkan",
      verifiedSubtitle: "Disahkan oleh Box Office Zone",
      verifiedTags: ["Dipercayai", "Profesional", "Disahkan"],
    },
  },
  impact: {
    badge: "Kesan Sebenar",
    headingLine1: "Apa Yang Pemasaran",
    headingLine2: "Sebenarnya Ubah",
    subtext: "Perbezaan antara senarai standard dan kehadiran pemasaran aktif di Box Office Zone.",
    colWithout: "Tanpa",
    colWith: "Dengan BOZ",
    rows: ["Keterlihatan Profil", "Capaian Penemuan", "Jumlah Penyertaan", "Penglibatan Penonton", "Kedudukan Carian"],
    footer: "Hasil perwakilan daripada penggunaan alat pemasaran aktif di platform.",
  },
  membership: {
    badge: "Tahap Keahlian",
    headingLine1: "Buka Lebih Banyak Capaian",
    headingLine2: "Pada Setiap Tahap",
    reachLabel: "Capaian Platform",
    tiers: [
      {
        name: "Standard",
        tag: "Kemasukan",
        tools: ["Senarai awam", "Penemuan asas", "Halaman profil"],
        locked: ["Sorotan", "Halaman Utama", "Ditaja", "Disahkan", "Keutamaan"],
      },
      {
        name: "Pro",
        tag: "Pertumbuhan",
        tools: ["Akses sorotan", "Penemuan keutamaan", "Capaian dipertingkat", "Analitik lanjutan"],
        locked: ["Hero halaman utama", "Reben ditaja", "Lencana disahkan"],
      },
      {
        name: "Premium",
        tag: "Maksimum",
        tools: ["Kehadiran halaman utama", "Penempatan ditaja", "Lencana disahkan", "Capaian maksimum", "Semua alat dibuka"],
        locked: [],
      },
    ],
    footer: "Butiran keahlian dan harga diurus secara peribadi dalam papan pemuka anda.",
  },
  broadcast: {
    eyebrow: "Capaian Penonton",
    headingLine1: "Satu Platform.",
    headingLine2: "Capaian Tanpa Had.",
    paragraph:
      "Setiap alat pemasaran yang anda aktifkan di Box Office Zone menghantar profil festival atau pencipta anda ke seluruh platform — mencapai pembuat filem, penonton, profesional industri, dan pengkritik secara serentak.",
    stats: [
      { label: "Purata peningkatan keterlihatan" },
      { label: "Pengguna platform aktif" },
      { label: "Capaian dengan tahap Pro" },
      { label: "Peningkatan jumlah penyertaan" },
    ],
    audiences: ["Pembuat Filem", "Penonton", "Pengarah", "Penerbit", "Pengkritik Filem", "Profesional Industri"],
    center: { title: "FESTIVAL ANDA", subtitle: "atau Profil Pencipta" },
  },
  finalCta: {
    eyebrow: "Bersedia untuk Berkembang?",
    headingLine1: "Dilihat.",
    headingLine2: "Capai Lebih Ramai.",
    headingLine3: "Berkembang Lebih Pantas.",
    paragraph:
      "Box Office Zone memberikan penganjur festival dan pencipta ekosistem keterlihatan paling berkuasa dalam industri filem dan seni.",
    list: ["Kehadiran Halaman Utama", "Penempatan Sorotan", "Keterlihatan Ditaja", "Kehadiran Disahkan", "Peningkatan Penemuan"],
    ctaPrimary: "Tingkatkan Kehadiran Anda",
    ctaSecondary: "Terokai Alat Keterlihatan",
  },
};

export default ms;
