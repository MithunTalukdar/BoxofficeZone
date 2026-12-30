import type { Dict } from "./en";

const ko: Dict = {
  hero: {
    badge: "노출 & 성장 플랫폼",
    words: ["BoxOfficeZone과", "함께", "성장하세요."],
    paragraph:
      "영화제 주최자와 창작자가 더 많은 관객에게 다가가고, 인지도를 높이고, 생태계 안에서 더 빠르게 성장할 수 있도록 설계된 강력한 노출 및 홍보 도구입니다.",
    ctaPrimary: "마케팅 도구 둘러보기",
    ctaSecondary: "노출도 높이기",
    dashboard: {
      label: "실시간 대시보드",
      badge: "스포트라이트 활성",
      metrics: [
        { label: "도달한 관객 수", delta: "+12%" },
        { label: "프로필 조회수", delta: "+8%" },
        { label: "홈페이지 순위", delta: "TOP 5" },
      ],
      today: "오늘",
      trendLabel: "노출도 추이",
      trendChange: "이번 달 +96%",
      placements: [
        { label: "홈페이지 — 추천", pos: "#1" },
        { label: "스포트라이트 섹션", pos: "활성" },
        { label: "발견 피드", pos: "TOP 3" },
        { label: "인기 창작자", pos: "#7" },
      ],
    },
  },
  platformMap: {
    badge: "플랫폼 노출 위치",
    headingLine1: "플랫폼 내에서",
    headingLine2: "노출되는 위치",
    hotspots: [
      { label: "홈페이지 히어로", desc: "페이지 최상단 추천 노출 — 모든 방문자가 가장 먼저 보는 위치입니다." },
      { label: "스포트라이트 섹션", desc: "발견 허브에서 로그인한 사용자에게 표시되는 전용 스포트라이트 카드입니다." },
      { label: "추천 캐러셀", desc: "엄선된 영화제와 창작자를 소개하는 가로 캐러셀로, 사이트 전역에서 노출됩니다." },
      { label: "인기 피드", desc: "활동 부스트를 기반으로 알고리즘에 의해 인기/발견 목록에 노출됩니다." },
      { label: "검색 우선순위", desc: "검색 결과와 필터링된 부문 페이지에서 우선 순위로 노출됩니다." },
    ],
    mock: {
      nav: ["발견", "출품", "주최자", "창작자"],
      featured: "추천",
      spotlightCol: "스포트라이트",
      featuredCol: "추천",
      top: "TOP",
      trending: "인기",
      searchPriority: "검색 우선순위",
    },
  },
  featureExplorer: {
    badge: "마케팅 도구",
    heading: "나만의 홍보 툴킷",
    tabs: [
      {
        label: "스포트라이트",
        headline: "스포트라이트에 오르세요",
        body: "스포트라이트 배치는 회원님의 영화제 또는 창작자 프로필을 플랫폼에서 시각적으로 가장 눈에 띄는 위치에 노출합니다. 활발히 활동하는 참여자를 위한 이 기능은 플랫폼에서 가장 활동적인 사용자들의 직접적인 참여를 이끌어냅니다.",
        bullets: ["최상단 노출", "펄스 하이라이트 애니메이션", "일반 목록보다 우선 노출", "모든 방문 사용자에게 노출"],
      },
      {
        label: "홈페이지",
        headline: "홈페이지를 차지하세요",
        body: "홈페이지 노출은 회원님을 Box Office Zone에서 가장 많이 방문하는 페이지에 직접 배치합니다. 영화 제작자든, 관객이든, 업계 관계자든 모든 방문자가 회원님의 영화제나 프로필을 가장 먼저 보게 됩니다.",
        bullets: ["첫인상을 좌우하는 노출 공간", "순환식 히어로 배너 위치", "전체 너비 비주얼 카드", "플랫폼 최고 수준의 도달력"],
      },
      {
        label: "스폰서",
        headline: "스폰서십으로 파급력을 키우세요",
        body: "스폰서 노출은 목록에 프로모션 리본을 추가하고, 발견 피드, 검색 결과, 부문 페이지, 추천 캐러셀 등 모든 관련 섹션에서 우선 배치를 보장합니다.",
        bullets: ["프로모션 리본 배지", "플랫폼 전역 노출", "발견 피드 우선순위", "부문 페이지 강조"],
      },
      {
        label: "발견",
        headline: "발견되세요",
        body: "발견 알고리즘은 방문 사용자에게 가장 관련성 높고 활발한 목록을 노출합니다. 마케팅 도구는 개인화된 추천 피드에서 더 자주, 더 높은 순위로 노출되는 데 필요한 신호를 프로필에 제공합니다.",
        bullets: ["알고리즘 순위 부스트", "개인화된 추천", "부문별 노출", "활동 가중 배치"],
      },
      {
        label: "인증",
        headline: "대규모로 신뢰를 구축하세요",
        body: "인증은 노출을 배가시키는 요소입니다. 목록에 표시된 인증 배지는 모든 접점에서 전문적 신뢰도를 나타내며, 더 높은 출품률, 더 많은 관객 신뢰, 더 나은 참여도를 이끌어냅니다.",
        bullets: ["플랫폼 전역 인증 배지", "모든 목록에 신뢰 신호", "큐레이션 결정 시 우선순위", "강화된 신뢰도 지표"],
      },
    ],
    visuals: {
      spotlightActiveBadge: "스포트라이트 활성",
      spotlightCardTitle: "World Cinema Festival 2026",
      spotlightCardSubtitle: "국제 · 장편 영화",
      spotlightBadge: "스포트라이트",
      spotlightStats: [
        { value: "248", label: "출품작" },
        { value: "62", label: "국가" },
        { value: "TOP 10", label: "순위" },
      ],
      homepageBadge: "홈페이지",
      sponsoredNames: ["World Cinema Festival", "Indie Shorts Open", "Documentary Lab"],
      sponsoredBadge: "스폰서",
      sponsoredDesc: "국제 · 접수 중",
      discoverySignals: "발견 신호",
      discoveryBars: [
        { label: "관련성 점수", val: 94 },
        { label: "활동 부스트", val: 88 },
        { label: "참여율", val: 79 },
        { label: "플랫폼 순위", val: 96 },
      ],
      verifiedTitle: "인증된 주최자",
      verifiedSubtitle: "Box Office Zone 인증",
      verifiedTags: ["신뢰", "전문성", "인증됨"],
    },
  },
  impact: {
    badge: "실질적 효과",
    headingLine1: "마케팅이",
    headingLine2: "실제로 바꾸는 것",
    subtext: "일반 목록과 Box Office Zone에서 활발한 마케팅 활동을 진행하는 경우의 차이입니다.",
    colWithout: "미사용 시",
    colWith: "BOZ 사용 시",
    rows: ["프로필 노출도", "발견 도달률", "출품 건수", "관객 참여도", "검색 노출 순위"],
    footer: "플랫폼에서 마케팅 도구를 활발히 사용한 경우의 대표적인 결과입니다.",
  },
  membership: {
    badge: "멤버십 등급",
    headingLine1: "모든 등급에서",
    headingLine2: "더 넓은 도달력을 여세요",
    reachLabel: "플랫폼 도달력",
    tiers: [
      {
        name: "Standard",
        tag: "기본",
        tools: ["공개 목록 등록", "기본 발견 기능", "프로필 페이지"],
        locked: ["스포트라이트", "홈페이지", "스폰서", "인증", "우선순위"],
      },
      {
        name: "Pro",
        tag: "성장",
        tools: ["스포트라이트 이용", "우선 발견", "확장된 도달력", "고급 분석"],
        locked: ["홈페이지 히어로", "스폰서 리본", "인증 배지"],
      },
      {
        name: "Premium",
        tag: "최대",
        tools: ["홈페이지 노출", "스폰서 배치", "인증 배지", "최대 도달력", "모든 도구 이용 가능"],
        locked: [],
      },
    ],
    footer: "멤버십 세부 정보와 요금은 대시보드에서 비공개로 관리됩니다.",
  },
  broadcast: {
    eyebrow: "관객 도달력",
    headingLine1: "하나의 플랫폼.",
    headingLine2: "무한한 도달력.",
    paragraph:
      "Box Office Zone에서 활성화하는 모든 마케팅 도구는 회원님의 영화제 또는 창작자 프로필을 플랫폼 전역으로 확산시켜, 영화 제작자, 관객, 업계 전문가, 평론가에게 동시에 다가갑니다.",
    stats: [
      { label: "평균 노출도 증가" },
      { label: "활성 플랫폼 사용자" },
      { label: "Pro 등급 도달력" },
      { label: "출품 건수 증가" },
    ],
    audiences: ["영화 제작자", "관객", "감독", "제작자", "영화 평론가", "업계 전문가"],
    center: { title: "당신의 영화제", subtitle: "또는 창작자 프로필" },
  },
  finalCta: {
    eyebrow: "성장할 준비가 되셨나요?",
    headingLine1: "주목받으세요.",
    headingLine2: "더 넓게 다가가세요.",
    headingLine3: "더 빠르게 성장하세요.",
    paragraph:
      "Box Office Zone은 영화 및 예술 산업에서 영화제 주최자와 창작자에게 가장 강력한 노출 생태계를 제공합니다.",
    list: ["홈페이지 노출", "스포트라이트 배치", "스폰서 노출", "인증된 존재감", "발견 부스트"],
    ctaPrimary: "존재감 높이기",
    ctaSecondary: "노출 도구 둘러보기",
  },
};

export default ko;
