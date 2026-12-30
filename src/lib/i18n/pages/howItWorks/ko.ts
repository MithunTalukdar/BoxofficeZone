import type { Dict } from "./en";

const ko: Dict = {
  meta: {
    title: "이용 방법 — BoxOfficeZone",
    description:
      "BoxOfficeZone이 영화제 주최자, 창작자, 관객을 하나의 강력한 생태계로 연결하는 방법을 알아보세요. 영화제 개최부터 수상까지 전체 여정을 살펴보세요.",
  },
  hero: {
    headlineLine1: "영화제,",
    headlineWord2: "창작자",
    headlineAmp: "&",
    headlineLine3: "관객이",
    headlineLine4: "만나는 곳.",
    subtitle:
      "BoxOfficeZone은 영화제의 마법이 살아 숨 쉬는 생태계입니다 — 첫 출품부터 마지막 기립 박수까지.",
    ctaStart: "영화제 시작하기",
    ctaSubmit: "프로젝트 출품하기",
    scroll: "스크롤",
    activity: {
      festivalPublished: "영화제 게시됨",
      projectSubmitted: "프로젝트 출품됨",
      invitationSent: "초대장 발송됨",
      ticketsSold: "티켓 판매됨",
      winnerAnnounced: "수상자 발표됨",
    },
  },
  ecosystem: {
    organizer: "주최자",
    creator: "창작자",
    audience: "관객",
  },
  stories: {
    sectionLabel: "세 가지 이야기, 하나의 플랫폼",
    heading: "모든 역할에는",
    headingHighlight: "각자의 여정이 있습니다",
    subtitle:
      "같은 생태계 속 세 가지 다른 여정을 따라가며, 그것들이 어떻게 특별한 결과로 이어지는지 확인해 보세요.",
    organizer: {
      chapter: "1장",
      role: "주최자",
      headline: "한 영화 제작자가 영화제를 열기로 결심합니다.",
      narrative:
        "가입 후 부문, 마감일, 티켓 등급, 상금 구조로 영화제 페이지를 만들고, 몇 분 만에 전 세계에 게시합니다.",
      steps: [
        "계정 만들기",
        "영화제 구성하기",
        "마감일 & 상금 설정하기",
        "전 세계에 게시하기",
      ],
    },
    creator: {
      chapter: "2장",
      role: "창작자",
      headline: "한 아티스트가 자신의 필생의 작품을 업로드합니다.",
      narrative:
        "멋진 프로젝트 프로필을 만들고, 엄선된 영화제를 둘러보고, 한 번의 클릭으로 출품하며, 재능을 알아본 주최자로부터 초대를 받습니다.",
      steps: [
        "프로젝트 업로드하기",
        "영화제 발견하기",
        "출품 & 결제하기",
        "상태 확인하기",
      ],
    },
    audience: {
      chapter: "3장",
      role: "관객",
      headline: "한 영화 애호가가 다음으로 볼 멋진 이야기를 찾습니다.",
      narrative:
        "엄선된 행사를 둘러보고, 예고편을 시청하고, 몇 초 만에 티켓을 구매하고, 전 세계 어디서든 현장 또는 온라인으로 상영에 참석합니다.",
      steps: [
        "행사 발견하기",
        "예고편 시청하기",
        "티켓 구매하기",
        "참석하기 & 즐기기",
      ],
    },
    visuals: {
      organizer: {
        dashboardTitle: "영화제 대시보드",
        live: "실시간",
        stats: {
          submissions: "출품작",
          categories: "부문",
          countries: "국가",
        },
        juryProgress: "심사 진행 현황",
        submissionItems: [
          "Desert Wind — 심사 중",
          "Resonance — 선정됨",
          "Eclipse — 후보 선정",
        ],
      },
      creator: {
        projectTitle: "Echoes of Light",
        projectFormat: "단편 영화 · 12분 · 드라마",
        tags: ["드라마", "수상 자격", "2026"],
        statusLabel: "출품 상태",
        entries: [
          { festival: "Sundance 2026", status: "심사 중" },
          { festival: "SXSW Film", status: "선정됨 ✓" },
          { festival: "Tribeca", status: "후보 지명" },
        ],
      },
      audience: {
        vipTicket: "VIP 티켓",
        eventNameLine1: "트라이베카 필름",
        eventNameLine2: "페스티벌 2026",
        dateLabel: "날짜",
        venueLabel: "장소",
        seatLabel: "좌석",
        scanToEnter: "스캔하여 입장",
        validConfirmed: "유효 · 확인됨",
      },
    },
  },
  discovery: {
    sectionLabel: "스마트 발견",
    heading: "살아 있는",
    headingHighlight: "발견 네트워크",
    subtitle:
      "저희의 지능형 생태계는 스마트 추천, 트렌드, 커뮤니티 신호를 기반으로 알맞은 영화제와 알맞은 창작자를 연결합니다.",
    categories: [
      "영화제",
      "시나리오 공모전",
      "사진",
      "애니메이션",
      "다큐멘터리",
      "단편 영화",
      "뮤직비디오",
      "댄스",
      "연극",
      "디지털 아트",
      "VR/XR",
      "학생 작품",
      "LGBTQ+",
      "국제",
      "아카데미상 자격 인증",
    ],
    features: [
      {
        title: "AI 추천",
        desc: "작품에 상을 줄 가능성이 가장 높은 영화제를 스마트하게 매칭합니다.",
      },
      {
        title: "인기 프로젝트",
        desc: "가장 화제가 되는 출품작과 떠오르는 창작자를 실시간으로 보여줍니다.",
      },
      {
        title: "전 세계 관객",
        desc: "130개국 이상의 심사위원과 업계 전문가에게 다가갑니다.",
      },
      {
        title: "실시간 활동 피드",
        desc: "지금 이 순간 일어나는 출품, 심사, 수상 소식을 확인하세요.",
      },
    ],
  },
  premium: {
    sectionLabel: "프리미엄 멤버십",
    heading: "무한한",
    headingHighlight: "가능성을",
    headingSuffix: "여세요",
    subtitle:
      "프리미엄 회원은 전 세계 창작 무대를 주도할 수 있는 스포트라이트, 도구, 그리고 도달력을 얻습니다.",
    badges: {
      verified: "인증됨",
      premium: "Premium",
      pro: "Pro",
      sponsored: "스폰서",
      awardQualifier: "수상 자격",
    },
    features: [
      {
        title: "우선 노출",
        desc: "검색 결과와 발견 피드 상단에 표시됩니다.",
      },
      {
        title: "추천 배치",
        desc: "홈페이지 스포트라이트 및 에디터 추천작으로 소개됩니다.",
      },
      {
        title: "고급 분석",
        desc: "심층 관객 인사이트, 출품 지표, 전환 데이터를 확인하세요.",
      },
      {
        title: "무제한 출품",
        desc: "출품하거나 받는 프로젝트 수에 제한이 없습니다.",
      },
      {
        title: "맞춤 브랜딩",
        desc: "브랜드 아이덴티티로 영화제 페이지를 화이트 라벨화하세요.",
      },
      {
        title: "우선 지원",
        desc: "전담 계정 매니저와 24시간 우선 응대를 제공합니다.",
      },
    ],
    rankingTitle: "추천 순위 부스트",
    ranking: [
      { name: "SXSW 필름 페스티벌", badge: "스폰서" },
      { name: "트라이베카 필름 페스티벌", badge: "PREMIUM" },
      { name: "부산국제영화제", badge: "PRO" },
      { name: "일반 영화제", badge: "BASIC" },
    ],
  },
  trust: {
    sectionLabel: "신뢰 & 커뮤니티",
    headingPart1: "신뢰를",
    headingHighlight1: "바탕으로",
    headingPart2: "커뮤니티의 힘으로",
    headingHighlight2: "나아갑니다",
    points: [
      "인증된 주최자",
      "안전한 출품",
      "투명한 심사",
      "안전한 결제",
      "실시간 업데이트",
      "데이터 보호",
    ],
    stats: {
      activeFestivals: "활성 영화제",
      creators: "창작자",
      countries: "국가",
      satisfaction: "만족도",
    },
    testimonial: {
      name: "Marcus Reid",
      title: "선댄스 대상 수상자",
      quote:
        "BoxOfficeZone은 제 커리어의 방향을 바꿔놓았습니다. 플랫폼은 매끄럽고, 커뮤니티는 진짜이며, 기회는 무한합니다.",
    },
    liveActivity: {
      title: "실시간 플랫폼 활동",
      items: [
        {
          text: "Echoes of Light가 SXSW 2026에 출품됨",
          time: "2초 전",
        },
        {
          text: "Resonance가 IDFA 최우수 다큐멘터리상 수상",
          time: "14초 전",
        },
        {
          text: "트라이베카 VIP 프리미어 티켓 47장 판매됨",
          time: "28초 전",
        },
        {
          text: "창작자가 베를린 영화제 2026에 초대됨",
          time: "1분 전",
        },
      ],
    },
  },
  cta: {
    headingLaunch: "영화제를 시작하세요.",
    headingDiscover: "인재를 발견하세요.",
    headingBuild: "창작",
    headingCommunities: "커뮤니티를 만드세요.",
    subtitle:
      "창의적 발견과 연결을 위한 세계 최고의 플랫폼에서 200만 명의 창작자와 12,000개 이상의 영화제와 함께하세요.",
    buttons: {
      createFestival: "영화제 만들기",
      uploadProject: "프로젝트 업로드",
      exploreFestivals: "영화제 둘러보기",
    },
    stats: {
      activeFestivals: "활성 영화제",
      registeredCreators: "등록된 창작자",
      countries: "국가",
    },
  },
};

export default ko;
