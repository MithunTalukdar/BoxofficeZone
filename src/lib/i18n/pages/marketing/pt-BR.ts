import type { Dict } from "./en";

const ptBR: Dict = {
  hero: {
    badge: "Plataforma de visibilidade e crescimento",
    words: ["Cresça", "Com", "BoxOfficeZone."],
    paragraph:
      "Ferramentas poderosas de visibilidade e promoção criadas para ajudar organizadores de festivais e criadores a alcançar públicos maiores, ganhar reconhecimento e crescer mais rápido dentro do ecossistema.",
    ctaPrimary: "Explorar ferramentas de marketing",
    ctaSecondary: "Impulsione sua visibilidade",
    dashboard: {
      label: "Painel ao vivo",
      badge: "Spotlight ativo",
      metrics: [
        { label: "Público alcançado", delta: "+12%" },
        { label: "Visualizações do perfil", delta: "+8%" },
        { label: "Ranking na página inicial", delta: "Top 5" },
      ],
      today: "hoje",
      trendLabel: "Tendência de visibilidade",
      trendChange: "+96% este mês",
      placements: [
        { label: "Página inicial — Destaque", pos: "#1" },
        { label: "Seção Spotlight", pos: "Ativo" },
        { label: "Feed de descoberta", pos: "Top 3" },
        { label: "Criadores em alta", pos: "#7" },
      ],
    },
  },
  platformMap: {
    badge: "Posicionamento na plataforma",
    headingLine1: "Onde você aparece",
    headingLine2: "dentro da plataforma",
    hotspots: [
      { label: "Hero da página inicial", desc: "Posição em destaque no topo da página — a primeira coisa que todo visitante vê." },
      { label: "Seção Spotlight", desc: "Cartões Spotlight exclusivos exibidos a usuários logados no hub de descoberta." },
      { label: "Carrossel de destaques", desc: "Carrossel horizontal de festivais e criadores selecionados, visível em toda a plataforma." },
      { label: "Feed de tendências", desc: "Exibido algoritmicamente em listas de tendências/descoberta com base no impulso de atividade." },
      { label: "Prioridade de busca", desc: "Posição prioritária nos resultados de busca e páginas de categoria filtradas." },
    ],
    mock: {
      nav: ["Descobrir", "Enviar", "Organizadores", "Criadores"],
      featured: "DESTAQUE",
      spotlightCol: "Spotlight",
      featuredCol: "Destaque",
      top: "TOPO",
      trending: "Em alta",
      searchPriority: "Prioridade de busca",
    },
  },
  featureExplorer: {
    badge: "Ferramentas de marketing",
    heading: "Seu kit de ferramentas de promoção",
    tabs: [
      {
        label: "Spotlight",
        headline: "Entre nos holofotes",
        body: "O posicionamento Spotlight coloca o perfil do seu festival ou criador na posição visualmente mais destacada da plataforma. Reservados para participantes ativos, os recursos Spotlight geram engajamento direto dos usuários mais ativos da plataforma.",
        bullets: ["Posicionamento acima da dobra", "Animação de destaque pulsante", "Prioridade sobre listagens padrão", "Visível para todos os usuários"],
      },
      {
        label: "Página inicial",
        headline: "Conquiste a página inicial",
        body: "O destaque na página inicial coloca você diretamente na página mais visitada do Box Office Zone. Todo visitante — cineasta, membro do público ou contato do setor — vê seu festival ou perfil primeiro.",
        bullets: ["Espaço de primeira impressão", "Posição rotativa no banner principal", "Cartão visual em largura total", "Maior alcance em toda a plataforma"],
      },
      {
        label: "Patrocinado",
        headline: "Amplifique com patrocínio",
        body: "A visibilidade patrocinada dá à sua listagem uma faixa promovida e garante posicionamento prioritário em todas as seções relevantes — feeds de descoberta, resultados de busca, páginas de categoria e carrosséis de destaque.",
        bullets: ["Selo de faixa promovida", "Posicionamento entre plataformas", "Prioridade no feed de descoberta", "Destaque nas páginas de categoria"],
      },
      {
        label: "Descoberta",
        headline: "Seja descoberto",
        body: "O algoritmo de descoberta exibe as listagens mais relevantes e ativas para os usuários. As ferramentas de marketing dão ao seu perfil os sinais necessários para ranquear mais alto e aparecer com mais frequência em feeds de recomendações personalizadas.",
        bullets: ["Impulso algorítmico de ranking", "Recomendações personalizadas", "Destaque específico por categoria", "Posicionamento ponderado por atividade"],
      },
      {
        label: "Verificado",
        headline: "Construa confiança em escala",
        body: "A verificação é um multiplicador de visibilidade. Um selo verificado na sua listagem sinaliza credibilidade profissional em cada ponto de contato — gerando taxas de envio maiores, mais confiança do público e melhor engajamento.",
        bullets: ["Selo verificado em toda a plataforma", "Sinal de confiança em todas as listagens", "Prioridade em decisões de curadoria", "Marcadores de credibilidade aprimorados"],
      },
    ],
    visuals: {
      spotlightActiveBadge: "SPOTLIGHT ATIVO",
      spotlightCardTitle: "World Cinema Festival 2026",
      spotlightCardSubtitle: "Internacional · Longas-metragens",
      spotlightBadge: "SPOTLIGHT",
      spotlightStats: [
        { value: "248", label: "Inscrições" },
        { value: "62", label: "Países" },
        { value: "Top 10", label: "Ranking" },
      ],
      homepageBadge: "PÁGINA INICIAL",
      sponsoredNames: ["World Cinema Festival", "Indie Shorts Open", "Documentary Lab"],
      sponsoredBadge: "PATROCINADO",
      sponsoredDesc: "Internacional · Aberto",
      discoverySignals: "Sinais de descoberta",
      discoveryBars: [
        { label: "Pontuação de relevância", val: 94 },
        { label: "Impulso de atividade", val: 88 },
        { label: "Taxa de engajamento", val: 79 },
        { label: "Ranking da plataforma", val: 96 },
      ],
      verifiedTitle: "Organizador verificado",
      verifiedSubtitle: "Certificado pelo Box Office Zone",
      verifiedTags: ["Confiável", "Profissional", "Certificado"],
    },
  },
  impact: {
    badge: "Impacto real",
    headingLine1: "O que o marketing",
    headingLine2: "realmente muda",
    subtext: "A diferença entre uma listagem padrão e uma presença de marketing ativa no Box Office Zone.",
    colWithout: "Sem",
    colWith: "Com BOZ",
    rows: ["Visibilidade do perfil", "Alcance de descoberta", "Volume de envios", "Engajamento do público", "Posição na busca"],
    footer: "Resultados representativos do uso ativo das ferramentas de marketing na plataforma.",
  },
  membership: {
    badge: "Níveis de associação",
    headingLine1: "Desbloqueie mais alcance",
    headingLine2: "em cada nível",
    reachLabel: "Alcance na plataforma",
    tiers: [
      {
        name: "Padrão",
        tag: "Inicial",
        tools: ["Listagem pública", "Descoberta básica", "Página de perfil"],
        locked: ["Spotlight", "Página inicial", "Patrocinado", "Verificado", "Prioridade"],
      },
      {
        name: "Pro",
        tag: "Crescimento",
        tools: ["Acesso ao Spotlight", "Descoberta prioritária", "Alcance ampliado", "Análises avançadas"],
        locked: ["Hero da página inicial", "Faixa patrocinada", "Selo verificado"],
      },
      {
        name: "Premium",
        tag: "Máximo",
        tools: ["Destaque na página inicial", "Posicionamento patrocinado", "Selo verificado", "Alcance máximo", "Todas as ferramentas desbloqueadas"],
        locked: [],
      },
    ],
    footer: "Os detalhes de associação e preços são gerenciados de forma privada no seu painel.",
  },
  broadcast: {
    eyebrow: "Alcance de público",
    headingLine1: "Uma plataforma.",
    headingLine2: "Alcance ilimitado.",
    paragraph:
      "Cada ferramenta de marketing que você ativa no Box Office Zone envia o perfil do seu festival ou criador por toda a plataforma — alcançando simultaneamente cineastas, público, profissionais do setor e críticos.",
    stats: [
      { label: "Aumento médio de visibilidade" },
      { label: "Usuários ativos da plataforma" },
      { label: "Alcance com o nível Pro" },
      { label: "Aumento no volume de envios" },
    ],
    audiences: ["Cineastas", "Público", "Diretores", "Produtores", "Críticos de cinema", "Profissionais do setor"],
    center: { title: "SEU FESTIVAL", subtitle: "ou perfil de criador" },
  },
  finalCta: {
    eyebrow: "Pronto para crescer?",
    headingLine1: "Seja visto.",
    headingLine2: "Alcance mais.",
    headingLine3: "Cresça mais rápido.",
    paragraph:
      "O Box Office Zone oferece a organizadores de festivais e criadores o ecossistema de visibilidade mais poderoso da indústria de cinema e artes.",
    list: ["Destaque na página inicial", "Posicionamento Spotlight", "Visibilidade patrocinada", "Presença verificada", "Impulso de descoberta"],
    ctaPrimary: "Impulsione sua presença",
    ctaSecondary: "Explorar ferramentas de visibilidade",
  },
};

export default ptBR;
