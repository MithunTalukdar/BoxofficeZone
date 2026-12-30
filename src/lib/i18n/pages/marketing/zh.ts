import type { Dict } from "./en";

const zh: Dict = {
  hero: {
    badge: "曝光与增长平台",
    words: ["成长", "与", "BoxOfficeZone。"],
    paragraph:
      "强大的曝光与推广工具，帮助电影节主办方和创作者触达更广泛的受众、获得认可，并在生态系统中更快成长。",
    ctaPrimary: "探索营销工具",
    ctaSecondary: "提升您的曝光度",
    dashboard: {
      label: "实时仪表盘",
      badge: "聚光灯已激活",
      metrics: [
        { label: "触达受众", delta: "+12%" },
        { label: "主页浏览量", delta: "+8%" },
        { label: "首页排名", delta: "前 5 名" },
      ],
      today: "今日",
      trendLabel: "曝光趋势",
      trendChange: "本月 +96%",
      placements: [
        { label: "首页 — 精选", pos: "#1" },
        { label: "聚光灯板块", pos: "进行中" },
        { label: "发现页信息流", pos: "前 3 名" },
        { label: "热门创作者", pos: "#7" },
      ],
    },
  },
  platformMap: {
    badge: "平台展示位置",
    headingLine1: "您将出现在",
    headingLine2: "平台的哪些位置",
    hotspots: [
      { label: "首页焦点位", desc: "页面最顶端的精选位置——每位访客最先看到的内容。" },
      { label: "聚光灯板块", desc: "在发现中心向已登录用户展示的专属聚光灯卡片。" },
      { label: "精选轮播", desc: "精选电影节和创作者的横向轮播，全站可见。" },
      { label: "热门推荐信息流", desc: "根据活跃度加成，通过算法在热门/发现列表中展示。" },
      { label: "搜索优先级", desc: "在搜索结果和筛选后的分类页面中获得优先位置。" },
    ],
    mock: {
      nav: ["发现", "提交作品", "主办方", "创作者"],
      featured: "精选",
      spotlightCol: "聚光灯",
      featuredCol: "精选",
      top: "置顶",
      trending: "热门",
      searchPriority: "搜索优先级",
    },
  },
  featureExplorer: {
    badge: "营销工具",
    heading: "您的推广工具箱",
    tabs: [
      {
        label: "聚光灯",
        headline: "走进聚光灯下",
        body: "聚光灯展示位将您的电影节或创作者主页放在平台上最醒目的位置。此功能仅限活跃参与者使用，能直接吸引平台最活跃用户的关注。",
        bullets: ["首屏可见位置", "脉动式高亮动画", "优先于常规列表", "对所有浏览用户可见"],
      },
      {
        label: "首页展示",
        headline: "占领首页",
        body: "首页展示会将您直接呈现在 Box Office Zone 访问量最高的页面上。无论是电影人、观众还是行业联系人，每位访客都会最先看到您的电影节或主页。",
        bullets: ["宝贵的第一印象位置", "轮播的主图位置", "全宽视觉卡片", "全平台最高曝光"],
      },
      {
        label: "赞助推广",
        headline: "借助赞助放大声量",
        body: "赞助曝光会为您的列表添加推广标签，并确保在所有相关板块——发现信息流、搜索结果、分类页面和精选轮播中获得优先展示。",
        bullets: ["推广标签徽章", "跨平台展示", "发现信息流优先", "分类页面突出显示"],
      },
      {
        label: "发现推荐",
        headline: "被更多人发现",
        body: "发现算法会向浏览用户展示最相关、最活跃的列表。营销工具为您的主页提供必要信号，帮助其排名更高，并更频繁地出现在个性化推荐信息流中。",
        bullets: ["算法排名加成", "个性化推荐", "分类专属展示", "按活跃度加权展示"],
      },
      {
        label: "已认证",
        headline: "大规模建立信任",
        body: "认证是曝光度的倍增器。列表上的认证徽章在每个触点上都传递专业可信度——带来更高的投稿率、更多观众信任和更好的互动。",
        bullets: ["全平台认证徽章", "所有列表的信任标志", "策展决策中的优先权", "增强的可信度标识"],
      },
    ],
    visuals: {
      spotlightActiveBadge: "聚光灯进行中",
      spotlightCardTitle: "World Cinema Festival 2026",
      spotlightCardSubtitle: "国际 · 剧情长片",
      spotlightBadge: "聚光灯",
      spotlightStats: [
        { value: "248", label: "投稿数" },
        { value: "62", label: "参赛国家" },
        { value: "前 10", label: "排名" },
      ],
      homepageBadge: "首页",
      sponsoredNames: ["World Cinema Festival", "Indie Shorts Open", "Documentary Lab"],
      sponsoredBadge: "赞助",
      sponsoredDesc: "国际 · 征片中",
      discoverySignals: "发现信号",
      discoveryBars: [
        { label: "相关性得分", val: 94 },
        { label: "活跃度加成", val: 88 },
        { label: "互动率", val: 79 },
        { label: "平台排名", val: 96 },
      ],
      verifiedTitle: "认证主办方",
      verifiedSubtitle: "Box Office Zone 官方认证",
      verifiedTags: ["值得信赖", "专业", "已认证"],
    },
  },
  impact: {
    badge: "真实成效",
    headingLine1: "营销工具",
    headingLine2: "真正改变了什么",
    subtext: "标准列表与在 Box Office Zone 上积极使用营销工具之间的差异。",
    colWithout: "未使用",
    colWith: "使用 BOZ 后",
    rows: ["主页曝光度", "被发现的机会", "投稿量", "受众互动", "搜索排名"],
    footer: "以上为平台上积极使用营销工具后的代表性成效数据。",
  },
  membership: {
    badge: "会员等级",
    headingLine1: "每个等级",
    headingLine2: "都能解锁更多曝光",
    reachLabel: "平台曝光度",
    tiers: [
      {
        name: "标准版",
        tag: "入门",
        tools: ["公开列表展示", "基础发现推荐", "主页页面"],
        locked: ["聚光灯", "首页展示", "赞助推广", "认证", "优先权"],
      },
      {
        name: "专业版",
        tag: "成长",
        tools: ["聚光灯权限", "优先发现推荐", "更高曝光度", "高级数据分析"],
        locked: ["首页焦点位", "赞助标签", "认证徽章"],
      },
      {
        name: "旗舰版",
        tag: "最大化",
        tools: ["首页展示", "赞助推广位", "认证徽章", "最大曝光度", "解锁全部工具"],
        locked: [],
      },
    ],
    footer: "会员详情与价格在您的仪表盘中私密管理。",
  },
  broadcast: {
    eyebrow: "受众覆盖",
    headingLine1: "一个平台。",
    headingLine2: "无限的触达。",
    paragraph:
      "您在 Box Office Zone 上激活的每一项营销工具，都会将您的电影节或创作者主页向整个平台广泛传播——同时触达电影人、观众、行业专业人士和影评人。",
    stats: [
      { label: "平均曝光度提升" },
      { label: "活跃平台用户" },
      { label: "专业版曝光覆盖率" },
      { label: "投稿量提升倍数" },
    ],
    audiences: ["电影人", "观众", "导演", "制片人", "影评人", "行业专业人士"],
    center: { title: "您的电影节", subtitle: "或创作者主页" },
  },
  finalCta: {
    eyebrow: "准备好成长了吗？",
    headingLine1: "被看见。",
    headingLine2: "触达更多人。",
    headingLine3: "更快成长。",
    paragraph:
      "Box Office Zone 为电影节主办方和创作者提供电影与艺术行业中最强大的曝光生态系统。",
    list: ["首页展示", "聚光灯展示位", "赞助曝光", "认证身份", "发现推荐加成"],
    ctaPrimary: "提升您的曝光度",
    ctaSecondary: "探索曝光工具",
  },
};

export default zh;
