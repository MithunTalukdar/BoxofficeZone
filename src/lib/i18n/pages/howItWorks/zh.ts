import type { Dict } from "./en";

const zh: Dict = {
  meta: {
    title: "运作方式 — BoxOfficeZone",
    description:
      "了解 BoxOfficeZone 如何在一个强大的生态系统中连接影展主办方、创作者与观众。探索从创建影展到荣获大奖的完整旅程。",
  },
  hero: {
    headlineLine1: "影展、",
    headlineWord2: "创作者",
    headlineAmp: "与",
    headlineLine3: "观众",
    headlineLine4: "在此相连。",
    subtitle:
      "BoxOfficeZone 是一个充满活力的生态系统，见证影展的魔力从第一次投稿延续到最终的起立喝彩。",
    ctaStart: "创建影展",
    ctaSubmit: "提交作品",
    scroll: "向下滚动",
    activity: {
      festivalPublished: "影展已发布",
      projectSubmitted: "作品已提交",
      invitationSent: "邀请已发送",
      ticketsSold: "门票已售出",
      winnerAnnounced: "获奖者已公布",
    },
  },
  ecosystem: {
    organizer: "主办方",
    creator: "创作者",
    audience: "观众",
  },
  stories: {
    sectionLabel: "三段故事，一个平台",
    heading: "每个角色都有属于自己的",
    headingHighlight: "旅程",
    subtitle:
      "跟随三条不同的路径，穿越同一个生态系统——见证它们如何汇聚成非凡的成果。",
    organizer: {
      chapter: "第一章",
      role: "主办方",
      headline: "一位电影人决定创办影展。",
      narrative:
        "他们注册账号，设置分类、截止日期、票种和奖项体系，构建影展主页——短短几分钟内即可向全世界发布。",
      steps: ["创建账号", "配置影展", "设置截止日期与奖项", "全球发布"],
    },
    creator: {
      chapter: "第二章",
      role: "创作者",
      headline: "一位艺术家上传了自己毕生的心血之作。",
      narrative:
        "他们打造精美的作品档案，浏览精选影展，一键提交作品，并被发现其才华的主办方发出邀请。",
      steps: ["上传作品", "发现影展", "提交并付费", "追踪状态"],
    },
    audience: {
      chapter: "第三章",
      role: "观众",
      headline: "一位影迷发现了自己下一个心动的故事。",
      narrative:
        "他们浏览精选活动、观看预告片、几秒钟内购买门票，并从世界任何角落观看放映——无论是现场还是线上。",
      steps: ["发现活动", "观看预告", "购买门票", "参与体验"],
    },
    visuals: {
      organizer: {
        dashboardTitle: "影展仪表盘",
        live: "实时",
        stats: {
          submissions: "投稿数",
          categories: "类别数",
          countries: "国家数",
        },
        juryProgress: "评审进度",
        submissionItems: [
          "Desert Wind — 审核中",
          "Resonance — 已录取",
          "Eclipse — 入围",
        ],
      },
      creator: {
        projectTitle: "Echoes of Light",
        projectFormat: "短片 · 12 分钟 · 剧情",
        tags: ["剧情", "获奖资格", "2026"],
        statusLabel: "投稿状态",
        entries: [
          { festival: "Sundance 2026", status: "审核中" },
          { festival: "SXSW Film", status: "已录取 ✓" },
          { festival: "Tribeca", status: "已提名" },
        ],
      },
      audience: {
        vipTicket: "贵宾票",
        eventNameLine1: "翠贝卡电影",
        eventNameLine2: "影展 2026",
        dateLabel: "日期",
        venueLabel: "场地",
        seatLabel: "座位",
        scanToEnter: "扫码入场",
        validConfirmed: "有效 · 已确认",
      },
    },
  },
  discovery: {
    sectionLabel: "智能发现",
    heading: "一个鲜活的",
    headingHighlight: "发现网络",
    subtitle:
      "我们的智能生态系统通过精准推荐、热门趋势和社区信号，将合适的影展与合适的创作者连接在一起。",
    categories: [
      "电影节",
      "剧本大赛",
      "摄影",
      "动画",
      "纪录片",
      "短片",
      "音乐视频",
      "舞蹈",
      "戏剧",
      "数字艺术",
      "VR/XR",
      "学生作品",
      "LGBTQ+",
      "国际",
      "奥斯卡资格赛",
    ],
    features: [
      {
        title: "AI 智能推荐",
        desc: "智能匹配您的作品与最有可能授奖的影展。",
      },
      {
        title: "热门作品",
        desc: "实时呈现最受关注的投稿与崭露头角的创作者。",
      },
      {
        title: "全球观众",
        desc: "触达 130 多个国家的评审与专业人士。",
      },
      {
        title: "实时动态",
        desc: "实时查看投稿、评审进展与获奖情况。",
      },
    ],
  },
  premium: {
    sectionLabel: "高级会员",
    heading: "解锁",
    headingHighlight: "无限",
    headingSuffix: "潜力",
    subtitle:
      "高级会员将获得聚光灯般的曝光、强大的工具和触及全球创意舞台的影响力。",
    badges: {
      verified: "已认证",
      premium: "高级会员",
      pro: "专业版",
      sponsored: "赞助推广",
      awardQualifier: "获奖资格",
    },
    features: [
      {
        title: "优先展示",
        desc: "在搜索结果和发现推荐中名列前茅。",
      },
      {
        title: "特色推荐位",
        desc: "首页焦点展示与编辑精选推荐。",
      },
      {
        title: "高级数据分析",
        desc: "深入的观众洞察、投稿指标与转化数据。",
      },
      {
        title: "无限投稿",
        desc: "提交或接收的作品数量不受限制。",
      },
      {
        title: "自定义品牌",
        desc: "为您的影展页面打造专属品牌形象。",
      },
      {
        title: "优先支持",
        desc: "专属客户经理，全天候优先响应。",
      },
    ],
    rankingTitle: "排名加权推荐",
    ranking: [
      { name: "SXSW Film Festival", badge: "赞助" },
      { name: "Tribeca Film Festival", badge: "高级会员" },
      { name: "Busan IFF", badge: "专业版" },
      { name: "标准影展", badge: "基础版" },
    ],
  },
  trust: {
    sectionLabel: "信任与社区",
    headingPart1: "以",
    headingHighlight1: "信任",
    headingPart2: "为基石，由",
    headingHighlight2: "社区",
    points: [
      "已认证主办方",
      "安全投稿",
      "公开透明评审",
      "安全支付",
      "实时更新",
      "数据保护",
    ],
    stats: {
      activeFestivals: "活跃影展",
      creators: "创作者",
      countries: "国家",
      satisfaction: "满意度",
    },
    testimonial: {
      name: "Marcus Reid",
      title: "圣丹斯电影节评审团大奖得主",
      quote:
        "BoxOfficeZone 改变了我的职业轨迹。这个平台流畅顺畅，社区真实可靠，机会无穷无尽。",
    },
    liveActivity: {
      title: "平台实时动态",
      items: [
        {
          text: "《Echoes of Light》已提交至 SXSW 2026",
          time: "2 秒前",
        },
        {
          text: "《Resonance》荣获 IDFA 最佳纪录片",
          time: "14 秒前",
        },
        {
          text: "翠贝卡贵宾首映场已售出 47 张门票",
          time: "28 秒前",
        },
        {
          text: "一位创作者受邀参加 2026 柏林电影节",
          time: "1 分钟前",
        },
      ],
    },
  },
  cta: {
    headingLaunch: "创办影展。",
    headingDiscover: "发掘人才。",
    headingBuild: "打造创意",
    headingCommunities: "社区。",
    subtitle:
      "加入 200 万创作者与 1.2 万多个影展的行列，畅享全球最强大的创意发现与连接平台。",
    buttons: {
      createFestival: "创建影展",
      uploadProject: "上传作品",
      exploreFestivals: "探索影展",
    },
    stats: {
      activeFestivals: "活跃影展",
      registeredCreators: "注册创作者",
      countries: "国家",
    },
  },
};

export default zh;
