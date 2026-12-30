import type { Dict } from "./en";

const de: Dict = {
  hero: {
    badge: "Sichtbarkeits- und Wachstumsplattform",
    words: ["Wachsen", "Mit", "BoxOfficeZone."],
    paragraph:
      "Leistungsstarke Sichtbarkeits- und Werbetools, die Festivalveranstaltern und Kreativen helfen, ein größeres Publikum zu erreichen, Anerkennung zu gewinnen und innerhalb des Ökosystems schneller zu wachsen.",
    ctaPrimary: "Marketing-Tools entdecken",
    ctaSecondary: "Sichtbarkeit steigern",
    dashboard: {
      label: "Live-Dashboard",
      badge: "Spotlight aktiv",
      metrics: [
        { label: "Erreichtes Publikum", delta: "+12 %" },
        { label: "Profilaufrufe", delta: "+8 %" },
        { label: "Startseiten-Rang", delta: "Top 5" },
      ],
      today: "heute",
      trendLabel: "Sichtbarkeitstrend",
      trendChange: "+96 % diesen Monat",
      placements: [
        { label: "Startseite — Empfohlen", pos: "#1" },
        { label: "Spotlight-Bereich", pos: "Aktiv" },
        { label: "Entdecken-Feed", pos: "Top 3" },
        { label: "Angesagte Kreative", pos: "#7" },
      ],
    },
  },
  platformMap: {
    badge: "Platzierung auf der Plattform",
    headingLine1: "Wo Sie erscheinen",
    headingLine2: "innerhalb der Plattform",
    hotspots: [
      { label: "Startseiten-Hero", desc: "Hervorgehobene Platzierung ganz oben — das Erste, was jeder Besucher sieht." },
      { label: "Spotlight-Bereich", desc: "Exklusive Spotlight-Karten für angemeldete Nutzer im Entdeckungsbereich." },
      { label: "Featured-Karussell", desc: "Horizontales Karussell kuratierter Festivals und Kreativer, plattformweit sichtbar." },
      { label: "Trend-Feed", desc: "Algorithmisch in Trend- und Entdeckungslisten hervorgehoben, basierend auf Aktivitäts-Boost." },
      { label: "Suchpriorität", desc: "Bevorzugte Position in Suchergebnissen und gefilterten Kategorieseiten." },
    ],
    mock: {
      nav: ["Entdecken", "Einreichen", "Veranstalter", "Kreative"],
      featured: "EMPFOHLEN",
      spotlightCol: "Spotlight",
      featuredCol: "Featured",
      top: "TOP",
      trending: "Trend",
      searchPriority: "Suchpriorität",
    },
  },
  featureExplorer: {
    badge: "Marketing-Tools",
    heading: "Ihr Werbe-Werkzeugkasten",
    tabs: [
      {
        label: "Spotlight",
        headline: "Ins Rampenlicht treten",
        body: "Die Spotlight-Platzierung stellt Ihr Festival- oder Kreativprofil an die auffälligste Position der Plattform. Spotlight-Features sind aktiven Teilnehmern vorbehalten und erzeugen direktes Engagement der aktivsten Nutzer der Plattform.",
        bullets: ["Platzierung oberhalb des Seitenumbruchs", "Pulsierende Hervorhebungsanimation", "Vorrang vor Standardeinträgen", "Sichtbar für alle Besucher"],
      },
      {
        label: "Startseite",
        headline: "Die Startseite erobern",
        body: "Die Startseiten-Vorstellung platziert Sie direkt auf der meistbesuchten Seite von Box Office Zone. Jeder Besucher — Filmschaffende, Publikum oder Branchenkontakt — sieht Ihr Festival oder Profil zuerst.",
        bullets: ["Wertvolle erste Eindrücke", "Rotierende Position im Hero-Banner", "Visuelle Karte in voller Breite", "Höchste plattformweite Reichweite"],
      },
      {
        label: "Gesponsert",
        headline: "Mit Sponsoring verstärken",
        body: "Gesponserte Sichtbarkeit versieht Ihren Eintrag mit einem Werbe-Banner und sichert eine bevorzugte Platzierung in allen relevanten Bereichen — Entdeckungs-Feeds, Suchergebnissen, Kategorieseiten und Featured-Karussells.",
        bullets: ["Werbe-Banner-Kennzeichnung", "Plattformübergreifende Platzierung", "Priorität im Entdeckungs-Feed", "Hervorhebung auf Kategorieseiten"],
      },
      {
        label: "Entdeckung",
        headline: "Entdeckt werden",
        body: "Der Entdeckungsalgorithmus zeigt Nutzern die relevantesten und aktivsten Einträge. Marketing-Tools geben Ihrem Profil die nötigen Signale, um höher zu ranken und häufiger in personalisierten Empfehlungs-Feeds zu erscheinen.",
        bullets: ["Algorithmischer Ranking-Boost", "Personalisierte Empfehlungen", "Kategoriespezifische Hervorhebung", "Aktivitätsgewichtete Platzierung"],
      },
      {
        label: "Verifiziert",
        headline: "Vertrauen im großen Stil aufbauen",
        body: "Verifizierung ist ein Sichtbarkeits-Multiplikator. Ein verifiziertes Abzeichen auf Ihrem Eintrag signalisiert professionelle Glaubwürdigkeit an jedem Kontaktpunkt — für höhere Einreichungsraten, mehr Vertrauen des Publikums und besseres Engagement.",
        bullets: ["Plattformweites Verifizierungs-Abzeichen", "Vertrauenssignal auf allen Einträgen", "Priorität bei Kuratierungsentscheidungen", "Erweiterte Glaubwürdigkeitsmerkmale"],
      },
    ],
    visuals: {
      spotlightActiveBadge: "SPOTLIGHT AKTIV",
      spotlightCardTitle: "World Cinema Festival 2026",
      spotlightCardSubtitle: "International · Spielfilme",
      spotlightBadge: "SPOTLIGHT",
      spotlightStats: [
        { value: "248", label: "Einreichungen" },
        { value: "62", label: "Länder" },
        { value: "Top 10", label: "Rang" },
      ],
      homepageBadge: "STARTSEITE",
      sponsoredNames: ["World Cinema Festival", "Indie Shorts Open", "Documentary Lab"],
      sponsoredBadge: "GESPONSERT",
      sponsoredDesc: "International · Offen",
      discoverySignals: "Entdeckungssignale",
      discoveryBars: [
        { label: "Relevanz-Score", val: 94 },
        { label: "Aktivitäts-Boost", val: 88 },
        { label: "Engagement-Rate", val: 79 },
        { label: "Plattform-Ranking", val: 96 },
      ],
      verifiedTitle: "Verifizierter Veranstalter",
      verifiedSubtitle: "Box Office Zone zertifiziert",
      verifiedTags: ["Vertrauenswürdig", "Professionell", "Zertifiziert"],
    },
  },
  impact: {
    badge: "Reale Wirkung",
    headingLine1: "Was Marketing",
    headingLine2: "wirklich verändert",
    subtext: "Der Unterschied zwischen einem Standardeintrag und aktiver Marketingpräsenz auf Box Office Zone.",
    colWithout: "Ohne",
    colWith: "Mit BOZ",
    rows: ["Profil-Sichtbarkeit", "Entdeckungsreichweite", "Einreichungsvolumen", "Publikums-Engagement", "Suchposition"],
    footer: "Repräsentative Ergebnisse aus der aktiven Nutzung von Marketing-Tools auf der Plattform.",
  },
  membership: {
    badge: "Mitgliedschaftsstufen",
    headingLine1: "Mehr Reichweite freischalten",
    headingLine2: "auf jeder Stufe",
    reachLabel: "Plattform-Reichweite",
    tiers: [
      {
        name: "Standard",
        tag: "Einstieg",
        tools: ["Öffentlicher Eintrag", "Grundlegende Entdeckung", "Profilseite"],
        locked: ["Spotlight", "Startseite", "Gesponsert", "Verifiziert", "Priorität"],
      },
      {
        name: "Pro",
        tag: "Wachstum",
        tools: ["Spotlight-Zugang", "Bevorzugte Entdeckung", "Erweiterte Reichweite", "Erweiterte Analysen"],
        locked: ["Startseiten-Hero", "Gesponsertes Banner", "Verifizierungs-Abzeichen"],
      },
      {
        name: "Premium",
        tag: "Maximum",
        tools: ["Startseiten-Vorstellung", "Gesponserte Platzierung", "Verifizierungs-Abzeichen", "Maximale Reichweite", "Alle Tools freigeschaltet"],
        locked: [],
      },
    ],
    footer: "Mitgliedschaftsdetails und Preise werden privat in Ihrem Dashboard verwaltet.",
  },
  broadcast: {
    eyebrow: "Publikumsreichweite",
    headingLine1: "Eine Plattform.",
    headingLine2: "Unbegrenzte Reichweite.",
    paragraph:
      "Jedes Marketing-Tool, das Sie auf Box Office Zone aktivieren, sendet Ihr Festival- oder Kreativprofil durch die gesamte Plattform — und erreicht gleichzeitig Filmschaffende, Publikum, Branchenprofis und Kritiker.",
    stats: [
      { label: "Durchschn. Sichtbarkeitszuwachs" },
      { label: "Aktive Plattformnutzer" },
      { label: "Reichweite mit Pro-Stufe" },
      { label: "Steigerung des Einreichungsvolumens" },
    ],
    audiences: ["Filmschaffende", "Publikum", "Regisseure", "Produzenten", "Filmkritiker", "Branchenprofis"],
    center: { title: "IHR FESTIVAL", subtitle: "oder Kreativprofil" },
  },
  finalCta: {
    eyebrow: "Bereit zu wachsen?",
    headingLine1: "Gesehen werden.",
    headingLine2: "Mehr erreichen.",
    headingLine3: "Schneller wachsen.",
    paragraph:
      "Box Office Zone bietet Festivalveranstaltern und Kreativen das stärkste Sichtbarkeits-Ökosystem der Film- und Kunstbranche.",
    list: ["Startseiten-Vorstellung", "Spotlight-Platzierung", "Gesponserte Sichtbarkeit", "Verifizierte Präsenz", "Entdeckungs-Boost"],
    ctaPrimary: "Präsenz steigern",
    ctaSecondary: "Sichtbarkeits-Tools entdecken",
  },
};

export default de;
