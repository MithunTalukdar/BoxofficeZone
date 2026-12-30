import type { Dict } from "./en";

const es: Dict = {
  hero: {
    badge: "Plataforma de visibilidad y crecimiento",
    words: ["Crece", "Con", "BoxOfficeZone."],
    paragraph:
      "Potentes herramientas de visibilidad y promoción diseñadas para ayudar a organizadores de festivales y creadores a llegar a audiencias más grandes, ganar reconocimiento y crecer más rápido dentro del ecosistema.",
    ctaPrimary: "Explorar herramientas de marketing",
    ctaSecondary: "Impulsa tu visibilidad",
    dashboard: {
      label: "Panel en vivo",
      badge: "Spotlight activo",
      metrics: [
        { label: "Audiencia alcanzada", delta: "+12%" },
        { label: "Vistas del perfil", delta: "+8%" },
        { label: "Ranking en portada", delta: "Top 5" },
      ],
      today: "hoy",
      trendLabel: "Tendencia de visibilidad",
      trendChange: "+96% este mes",
      placements: [
        { label: "Portada — Destacado", pos: "#1" },
        { label: "Sección Spotlight", pos: "Activo" },
        { label: "Feed de descubrimiento", pos: "Top 3" },
        { label: "Creadores en tendencia", pos: "#7" },
      ],
    },
  },
  platformMap: {
    badge: "Ubicación en la plataforma",
    headingLine1: "Dónde apareces",
    headingLine2: "dentro de la plataforma",
    hotspots: [
      { label: "Hero de la portada", desc: "Ubicación destacada en la parte superior — lo primero que ve cada visitante." },
      { label: "Sección Spotlight", desc: "Tarjetas Spotlight exclusivas mostradas a usuarios registrados en el centro de descubrimiento." },
      { label: "Carrusel destacado", desc: "Carrusel horizontal de festivales y creadores seleccionados, visible en toda la plataforma." },
      { label: "Feed de tendencias", desc: "Aparece algorítmicamente en listas de tendencias/descubrimiento según el impulso de actividad." },
      { label: "Prioridad de búsqueda", desc: "Posición prioritaria en resultados de búsqueda y páginas de categorías filtradas." },
    ],
    mock: {
      nav: ["Descubrir", "Enviar", "Organizadores", "Creadores"],
      featured: "DESTACADO",
      spotlightCol: "Spotlight",
      featuredCol: "Destacado",
      top: "TOP",
      trending: "Tendencia",
      searchPriority: "Prioridad de búsqueda",
    },
  },
  featureExplorer: {
    badge: "Herramientas de marketing",
    heading: "Tu caja de herramientas de promoción",
    tabs: [
      {
        label: "Spotlight",
        headline: "Entra en el Spotlight",
        body: "La ubicación Spotlight coloca tu perfil de festival o creador en la posición más visible de la plataforma. Reservadas para participantes activos, las funciones Spotlight generan interacción directa con los usuarios más activos de la plataforma.",
        bullets: ["Ubicación en la parte superior visible", "Animación de resalte pulsante", "Prioridad sobre listados estándar", "Visible para todos los usuarios"],
      },
      {
        label: "Portada",
        headline: "Domina la portada",
        body: "Aparecer en la portada te coloca directamente en la página más visitada de Box Office Zone. Cada visitante — cineasta, espectador o contacto de la industria — ve primero tu festival o perfil.",
        bullets: ["Espacio de primera impresión", "Posición rotativa en el banner principal", "Tarjeta visual de ancho completo", "Máximo alcance en toda la plataforma"],
      },
      {
        label: "Patrocinado",
        headline: "Amplifica con patrocinio",
        body: "La visibilidad patrocinada añade una cinta de promoción a tu listado y garantiza una ubicación prioritaria en todas las secciones relevantes — feeds de descubrimiento, resultados de búsqueda, páginas de categorías y carruseles destacados.",
        bullets: ["Insignia de cinta promocionada", "Ubicación en toda la plataforma", "Prioridad en el feed de descubrimiento", "Prominencia en páginas de categorías"],
      },
      {
        label: "Descubrimiento",
        headline: "Hazte descubrir",
        body: "El algoritmo de descubrimiento muestra a los usuarios los listados más relevantes y activos. Las herramientas de marketing le dan a tu perfil las señales necesarias para posicionarse mejor y aparecer con más frecuencia en los feeds de recomendaciones personalizadas.",
        bullets: ["Impulso algorítmico de posicionamiento", "Recomendaciones personalizadas", "Visibilidad específica por categoría", "Ubicación ponderada por actividad"],
      },
      {
        label: "Verificado",
        headline: "Genera confianza a gran escala",
        body: "La verificación es un multiplicador de visibilidad. Una insignia verificada en tu listado transmite credibilidad profesional en cada punto de contacto — impulsando mayores tasas de envío, más confianza del público y mejor interacción.",
        bullets: ["Insignia verificada en toda la plataforma", "Señal de confianza en todos los listados", "Prioridad en decisiones de curaduría", "Marcadores de credibilidad mejorados"],
      },
    ],
    visuals: {
      spotlightActiveBadge: "SPOTLIGHT ACTIVO",
      spotlightCardTitle: "World Cinema Festival 2026",
      spotlightCardSubtitle: "Internacional · Largometrajes",
      spotlightBadge: "SPOTLIGHT",
      spotlightStats: [
        { value: "248", label: "Inscripciones" },
        { value: "62", label: "Países" },
        { value: "Top 10", label: "Ranking" },
      ],
      homepageBadge: "PORTADA",
      sponsoredNames: ["World Cinema Festival", "Indie Shorts Open", "Documentary Lab"],
      sponsoredBadge: "PATROCINADO",
      sponsoredDesc: "Internacional · Abierto",
      discoverySignals: "Señales de descubrimiento",
      discoveryBars: [
        { label: "Puntuación de relevancia", val: 94 },
        { label: "Impulso de actividad", val: 88 },
        { label: "Tasa de interacción", val: 79 },
        { label: "Ranking de plataforma", val: 96 },
      ],
      verifiedTitle: "Organizador verificado",
      verifiedSubtitle: "Certificado por Box Office Zone",
      verifiedTags: ["Confiable", "Profesional", "Certificado"],
    },
  },
  impact: {
    badge: "Impacto real",
    headingLine1: "Lo que el marketing",
    headingLine2: "realmente cambia",
    subtext: "La diferencia entre un listado estándar y una presencia de marketing activa en Box Office Zone.",
    colWithout: "Sin",
    colWith: "Con BOZ",
    rows: ["Visibilidad del perfil", "Alcance de descubrimiento", "Volumen de envíos", "Interacción de la audiencia", "Posición de búsqueda"],
    footer: "Resultados representativos del uso activo de herramientas de marketing en la plataforma.",
  },
  membership: {
    badge: "Niveles de membresía",
    headingLine1: "Desbloquea más alcance",
    headingLine2: "en cada nivel",
    reachLabel: "Alcance en la plataforma",
    tiers: [
      {
        name: "Estándar",
        tag: "Inicial",
        tools: ["Listado público", "Descubrimiento básico", "Página de perfil"],
        locked: ["Spotlight", "Portada", "Patrocinado", "Verificado", "Prioridad"],
      },
      {
        name: "Pro",
        tag: "Crecimiento",
        tools: ["Acceso a Spotlight", "Descubrimiento prioritario", "Alcance mejorado", "Analíticas avanzadas"],
        locked: ["Hero de portada", "Cinta patrocinada", "Insignia verificada"],
      },
      {
        name: "Premium",
        tag: "Máximo",
        tools: ["Aparición en portada", "Ubicación patrocinada", "Insignia verificada", "Alcance máximo", "Todas las herramientas desbloqueadas"],
        locked: [],
      },
    ],
    footer: "Los detalles de membresía y precios se gestionan de forma privada en tu panel.",
  },
  broadcast: {
    eyebrow: "Alcance de audiencia",
    headingLine1: "Una plataforma.",
    headingLine2: "Alcance ilimitado.",
    paragraph:
      "Cada herramienta de marketing que activas en Box Office Zone envía tu perfil de festival o creador a través de la plataforma — llegando simultáneamente a cineastas, público, profesionales de la industria y críticos.",
    stats: [
      { label: "Aumento promedio de visibilidad" },
      { label: "Usuarios activos de la plataforma" },
      { label: "Alcance con el nivel Pro" },
      { label: "Aumento del volumen de envíos" },
    ],
    audiences: ["Cineastas", "Público", "Directores", "Productores", "Críticos de cine", "Profesionales de la industria"],
    center: { title: "TU FESTIVAL", subtitle: "o perfil de creador" },
  },
  finalCta: {
    eyebrow: "¿Listo para crecer?",
    headingLine1: "Que te vean.",
    headingLine2: "Llega a más gente.",
    headingLine3: "Crece más rápido.",
    paragraph:
      "Box Office Zone ofrece a organizadores de festivales y creadores el ecosistema de visibilidad más potente de la industria del cine y las artes.",
    list: ["Aparición en portada", "Ubicación Spotlight", "Visibilidad patrocinada", "Presencia verificada", "Impulso de descubrimiento"],
    ctaPrimary: "Impulsa tu presencia",
    ctaSecondary: "Explorar herramientas de visibilidad",
  },
};

export default es;
