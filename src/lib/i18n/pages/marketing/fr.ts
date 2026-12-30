import type { Dict } from "./en";

const fr: Dict = {
  hero: {
    badge: "Plateforme de visibilité et de croissance",
    words: ["Grandir", "Avec", "BoxOfficeZone."],
    paragraph:
      "Des outils de visibilité et de promotion puissants conçus pour aider les organisateurs de festivals et les créateurs à toucher un public plus large, gagner en reconnaissance et croître plus vite au sein de l'écosystème.",
    ctaPrimary: "Découvrir les outils marketing",
    ctaSecondary: "Booster votre visibilité",
    dashboard: {
      label: "Tableau de bord en direct",
      badge: "Spotlight actif",
      metrics: [
        { label: "Audience atteinte", delta: "+12 %" },
        { label: "Vues du profil", delta: "+8 %" },
        { label: "Rang sur la page d'accueil", delta: "Top 5" },
      ],
      today: "aujourd'hui",
      trendLabel: "Tendance de visibilité",
      trendChange: "+96 % ce mois-ci",
      placements: [
        { label: "Accueil — En vedette", pos: "#1" },
        { label: "Section Spotlight", pos: "Actif" },
        { label: "Flux Découverte", pos: "Top 3" },
        { label: "Créateurs tendance", pos: "#7" },
      ],
    },
  },
  platformMap: {
    badge: "Placement sur la plateforme",
    headingLine1: "Où vous apparaissez",
    headingLine2: "sur la plateforme",
    hotspots: [
      { label: "Hero de la page d'accueil", desc: "Placement en vedette en haut de page — la première chose que voit chaque visiteur." },
      { label: "Section Spotlight", desc: "Cartes Spotlight dédiées, affichées aux utilisateurs connectés dans le hub de découverte." },
      { label: "Carrousel En vedette", desc: "Carrousel horizontal de festivals et créateurs sélectionnés, visible sur toute la plateforme." },
      { label: "Flux tendance", desc: "Mis en avant algorithmiquement dans les listes tendance/découverte selon le boost d'activité." },
      { label: "Priorité de recherche", desc: "Position prioritaire dans les résultats de recherche et les pages de catégories filtrées." },
    ],
    mock: {
      nav: ["Découvrir", "Soumettre", "Organisateurs", "Créateurs"],
      featured: "EN VEDETTE",
      spotlightCol: "Spotlight",
      featuredCol: "En vedette",
      top: "TOP",
      trending: "Tendance",
      searchPriority: "Priorité recherche",
    },
  },
  featureExplorer: {
    badge: "Outils marketing",
    heading: "Votre boîte à outils promotionnelle",
    tabs: [
      {
        label: "Spotlight",
        headline: "Entrez sous les projecteurs",
        body: "Le placement Spotlight positionne votre profil de festival ou de créateur à l'emplacement le plus visible de la plateforme. Réservées aux participants actifs, les fonctionnalités Spotlight génèrent un engagement direct des utilisateurs les plus actifs de la plateforme.",
        bullets: ["Placement au-dessus de la ligne de flottaison", "Animation de surbrillance pulsante", "Priorité sur les annonces standard", "Visible par tous les utilisateurs"],
      },
      {
        label: "Accueil",
        headline: "Occupez la page d'accueil",
        body: "La mise en avant sur l'accueil vous place directement sur la page la plus visitée de Box Office Zone. Chaque visiteur — cinéaste, spectateur ou contact professionnel — voit d'abord votre festival ou profil.",
        bullets: ["Espace de première impression", "Position rotative dans la bannière hero", "Carte visuelle pleine largeur", "Portée maximale sur toute la plateforme"],
      },
      {
        label: "Sponsorisé",
        headline: "Amplifiez avec le sponsoring",
        body: "La visibilité sponsorisée ajoute un ruban promu à votre annonce et garantit un placement prioritaire dans toutes les sections pertinentes — flux de découverte, résultats de recherche, pages de catégories et carrousels en vedette.",
        bullets: ["Badge de ruban promu", "Placement multiplateforme", "Priorité dans le flux découverte", "Mise en avant sur les pages de catégories"],
      },
      {
        label: "Découverte",
        headline: "Faites-vous découvrir",
        body: "L'algorithme de découverte présente les annonces les plus pertinentes et actives aux utilisateurs. Les outils marketing donnent à votre profil les signaux nécessaires pour mieux se classer et apparaître plus fréquemment dans les flux de recommandations personnalisées.",
        bullets: ["Boost de classement algorithmique", "Recommandations personnalisées", "Mise en avant par catégorie", "Placement pondéré par l'activité"],
      },
      {
        label: "Vérifié",
        headline: "Bâtissez la confiance à grande échelle",
        body: "La vérification est un multiplicateur de visibilité. Un badge vérifié sur votre annonce signale une crédibilité professionnelle à chaque point de contact — favorisant des taux de soumission plus élevés, plus de confiance du public et un meilleur engagement.",
        bullets: ["Badge vérifié sur toute la plateforme", "Signal de confiance sur toutes les annonces", "Priorité dans les décisions de curation", "Marqueurs de crédibilité renforcés"],
      },
    ],
    visuals: {
      spotlightActiveBadge: "SPOTLIGHT ACTIF",
      spotlightCardTitle: "World Cinema Festival 2026",
      spotlightCardSubtitle: "International · Longs métrages",
      spotlightBadge: "SPOTLIGHT",
      spotlightStats: [
        { value: "248", label: "Inscriptions" },
        { value: "62", label: "Pays" },
        { value: "Top 10", label: "Classement" },
      ],
      homepageBadge: "ACCUEIL",
      sponsoredNames: ["World Cinema Festival", "Indie Shorts Open", "Documentary Lab"],
      sponsoredBadge: "SPONSORISÉ",
      sponsoredDesc: "International · Ouvert",
      discoverySignals: "Signaux de découverte",
      discoveryBars: [
        { label: "Score de pertinence", val: 94 },
        { label: "Boost d'activité", val: 88 },
        { label: "Taux d'engagement", val: 79 },
        { label: "Classement plateforme", val: 96 },
      ],
      verifiedTitle: "Organisateur vérifié",
      verifiedSubtitle: "Certifié Box Office Zone",
      verifiedTags: ["Fiable", "Professionnel", "Certifié"],
    },
  },
  impact: {
    badge: "Impact réel",
    headingLine1: "Ce que le marketing",
    headingLine2: "change vraiment",
    subtext: "La différence entre une annonce standard et une présence marketing active sur Box Office Zone.",
    colWithout: "Sans",
    colWith: "Avec BOZ",
    rows: ["Visibilité du profil", "Portée de découverte", "Volume de soumissions", "Engagement du public", "Position de recherche"],
    footer: "Résultats représentatifs de l'utilisation active des outils marketing sur la plateforme.",
  },
  membership: {
    badge: "Niveaux d'adhésion",
    headingLine1: "Débloquez plus de portée",
    headingLine2: "à chaque niveau",
    reachLabel: "Portée sur la plateforme",
    tiers: [
      {
        name: "Standard",
        tag: "Entrée",
        tools: ["Annonce publique", "Découverte de base", "Page de profil"],
        locked: ["Spotlight", "Accueil", "Sponsorisé", "Vérifié", "Priorité"],
      },
      {
        name: "Pro",
        tag: "Croissance",
        tools: ["Accès Spotlight", "Découverte prioritaire", "Portée accrue", "Analyses avancées"],
        locked: ["Hero page d'accueil", "Ruban sponsorisé", "Badge vérifié"],
      },
      {
        name: "Premium",
        tag: "Maximum",
        tools: ["Mise en avant sur l'accueil", "Placement sponsorisé", "Badge vérifié", "Portée maximale", "Tous les outils débloqués"],
        locked: [],
      },
    ],
    footer: "Les détails d'adhésion et les tarifs sont gérés en privé dans votre tableau de bord.",
  },
  broadcast: {
    eyebrow: "Portée de l'audience",
    headingLine1: "Une plateforme.",
    headingLine2: "Une portée illimitée.",
    paragraph:
      "Chaque outil marketing activé sur Box Office Zone diffuse votre profil de festival ou de créateur à travers la plateforme — atteignant simultanément cinéastes, spectateurs, professionnels du secteur et critiques.",
    stats: [
      { label: "Hausse moyenne de visibilité" },
      { label: "Utilisateurs actifs de la plateforme" },
      { label: "Portée avec le niveau Pro" },
      { label: "Hausse du volume de soumissions" },
    ],
    audiences: ["Cinéastes", "Spectateurs", "Réalisateurs", "Producteurs", "Critiques de cinéma", "Professionnels du secteur"],
    center: { title: "VOTRE FESTIVAL", subtitle: "ou profil de créateur" },
  },
  finalCta: {
    eyebrow: "Prêt à grandir ?",
    headingLine1: "Soyez vu.",
    headingLine2: "Touchez plus de monde.",
    headingLine3: "Grandissez plus vite.",
    paragraph:
      "Box Office Zone offre aux organisateurs de festivals et aux créateurs l'écosystème de visibilité le plus puissant de l'industrie du cinéma et des arts.",
    list: ["Mise en avant sur l'accueil", "Placement Spotlight", "Visibilité sponsorisée", "Présence vérifiée", "Boost de découverte"],
    ctaPrimary: "Booster votre présence",
    ctaSecondary: "Découvrir les outils de visibilité",
  },
};

export default fr;
