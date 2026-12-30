import { CREATIVE_FONT_OPTIONS } from "@/lib/fonts/creative-fonts";
import { newElementId, type CanvasBackground, type CanvasElement, type CanvasFrame, type CanvasScene } from "@/components/canvas/CanvasEditor";

/* ── SVG → base64 data URL helper (works in browser & Node/SSR) ── */
export function svgToDataUri(svg: string): string {
  const clean = svg.trim();
  if (typeof window !== "undefined" && typeof window.btoa === "function") {
    const bytes = new TextEncoder().encode(clean);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return `data:image/svg+xml;base64,${window.btoa(binary)}`;
  }
  return `data:image/svg+xml;base64,${Buffer.from(clean, "utf8").toString("base64")}`;
}

/* ── Laurel Designs (7 classic + 7 new bespoke vector designs) ── */
export interface LaurelDesignMeta {
  id: string;
  label: string;
  tag: "Classic" | "Modern" | "Gala" | "Cinema";
}

export const LAUREL_DESIGNS: readonly LaurelDesignMeta[] = [
  { id: "1", label: "Classic I", tag: "Classic" },
  { id: "2", label: "Classic II", tag: "Classic" },
  { id: "3", label: "Classic III", tag: "Classic" },
  { id: "4", label: "Classic IV", tag: "Classic" },
  { id: "5", label: "Classic V", tag: "Classic" },
  { id: "6", label: "Classic VI", tag: "Classic" },
  { id: "7", label: "Classic VII", tag: "Classic" },
  { id: "8", label: "Regal Olive", tag: "Gala" },
  { id: "9", label: "Grand Starlight", tag: "Gala" },
  { id: "10", label: "Royal Double", tag: "Gala" },
  { id: "11", label: "Art Deco", tag: "Modern" },
  { id: "12", label: "Minimal Arc", tag: "Modern" },
  { id: "13", label: "35mm Cinema", tag: "Cinema" },
  { id: "14", label: "Crown Crest", tag: "Gala" },
] as const;

export interface LaurelFinish {
  id: string;
  label: string;
  color: string;
  bg: string;
  isBlackOnWhite: boolean;
  swatchGradient?: string;
}

export const LAUREL_FINISHES: readonly LaurelFinish[] = [
  { id: "obsidian-ink", label: "Black / White", color: "#0B0D14", bg: "#FFFFFF", isBlackOnWhite: true },
  { id: "pure-chalk", label: "White / Black", color: "#FFFFFF", bg: "#090A12", isBlackOnWhite: false },
  { id: "imperial-gold", label: "Imperial Gold", color: "#E5C158", bg: "#0A0912", isBlackOnWhite: false, swatchGradient: "linear-gradient(135deg,#B8860B,#F7DF8D,#D4AF37)" },
  { id: "antique-gold", label: "Antique Gold", color: "#9C710C", bg: "#FFFBEB", isBlackOnWhite: true, swatchGradient: "linear-gradient(135deg,#8A6208,#CFA02C)" },
  { id: "rose-gold", label: "Rose Gold", color: "#E8B0A6", bg: "#140B13", isBlackOnWhite: false, swatchGradient: "linear-gradient(135deg,#B76E79,#F2C6BE)" },
  { id: "platinum", label: "Platinum", color: "#DCE3EE", bg: "#0D111A", isBlackOnWhite: false, swatchGradient: "linear-gradient(135deg,#9AA5B8,#F0F4FA)" },
  { id: "emerald-gala", label: "Emerald & Gold", color: "#E3C167", bg: "#06211A", isBlackOnWhite: false, swatchGradient: "linear-gradient(135deg,#0C3E30,#E3C167)" },
  { id: "royal-violet", label: "Royal Violet", color: "#CDB2FF", bg: "#120A24", isBlackOnWhite: false, swatchGradient: "linear-gradient(135deg,#6D28D9,#C4B5FD)" },
  { id: "crimson-gala", label: "Crimson & Gold", color: "#F6D58B", bg: "#2B0810", isBlackOnWhite: false, swatchGradient: "linear-gradient(135deg,#7A1026,#F6D58B)" },
] as const;

/* ── Official Ornate SVG Seals & Badges (shared by Certificate + Poster) ── */
function makeRosetteSealSvg(primary: string, secondary: string, ink: string, labelTop: string, labelMid: string, labelBot: string): string {
  const teeth: string[] = [];
  const total = 36;
  for (let i = 0; i < total * 2; i++) {
    const r = i % 2 === 0 ? 116 : 103;
    const a = (i * Math.PI) / total - Math.PI / 2;
    teeth.push(`${(130 + r * Math.cos(a)).toFixed(1)},${(130 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 280" width="260" height="280">
    <defs>
      <linearGradient id="sealGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${primary}"/>
        <stop offset="50%" stop-color="${secondary}"/>
        <stop offset="100%" stop-color="${primary}"/>
      </linearGradient>
    </defs>
    <polygon points="88,200 66,274 102,256 122,276 128,208" fill="${primary}" opacity="0.92"/>
    <polygon points="172,200 194,274 158,256 138,276 132,208" fill="${primary}" opacity="0.92"/>
    <polygon points="${teeth.join(" ")}" fill="url(#sealGrad)" stroke="${ink}" stroke-width="2" stroke-opacity="0.35"/>
    <circle cx="130" cy="130" r="88" fill="none" stroke="${ink}" stroke-width="2.5" stroke-opacity="0.5"/>
    <circle cx="130" cy="130" r="78" fill="none" stroke="${ink}" stroke-width="1.5" stroke-dasharray="4 4" stroke-opacity="0.5"/>
    <text x="130" y="102" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-size="16" font-weight="800" letter-spacing="3" fill="${ink}">${labelTop}</text>
    <text x="130" y="138" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="25" font-weight="700" letter-spacing="1.5" fill="${ink}">${labelMid}</text>
    <text x="130" y="166" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="3" fill="${ink}">${labelBot}</text>
    <polygon points="130,68 134,79 146,79 136,86 140,97 130,90 120,97 124,86 114,79 126,79" fill="${ink}" opacity="0.85"/>
  </svg>`;
}

function makeStarCrestSvg(accent: string, ink: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 220" width="260" height="220">
    <path d="M130 16 L146 62 L195 62 L155 91 L170 138 L130 109 L90 138 L105 91 L65 62 L114 62 Z" fill="none" stroke="${accent}" stroke-width="5"/>
    <circle cx="130" cy="84" r="22" fill="${accent}" opacity="0.2"/>
    <polygon points="130,62 136,78 152,78 139,88 144,104 130,94 116,104 121,88 108,78 124,78" fill="${accent}"/>
    <line x1="22" y1="176" x2="238" y2="176" stroke="${accent}" stroke-width="2" opacity="0.7"/>
    <text x="130" y="204" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-size="18" font-weight="700" letter-spacing="5" fill="${ink}">JURY HONORS</text>
  </svg>`;
}

function makeMinimalSealSvg(accent: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="220" height="220">
    <circle cx="110" cy="110" r="96" fill="none" stroke="${accent}" stroke-width="3"/>
    <circle cx="110" cy="110" r="82" fill="none" stroke="${accent}" stroke-width="1.5" stroke-dasharray="6 6"/>
    <path d="M62 110 A48 48 0 1 1 158 110 A48 48 0 1 1 62 110 Z" fill="none" stroke="${accent}" stroke-width="2"/>
    <text x="110" y="106" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-size="15" font-weight="800" letter-spacing="3.5" fill="${accent}">VERIFIED</text>
    <text x="110" y="128" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="3" fill="${accent}">OFFICIAL</text>
  </svg>`;
}

export interface StudioStampAsset {
  key: string;
  name: string;
  src: string;
}

export const OFFICIAL_SEALS: readonly StudioStampAsset[] = [
  { key: "gold-rosette", name: "Imperial Gold Seal", src: svgToDataUri(makeRosetteSealSvg("#C59722", "#F7DF8A", "#241902", "OFFICIAL", "AWARD", "WINNER")) },
  { key: "obsidian-selection", name: "Official Selection Crest", src: svgToDataUri(makeRosetteSealSvg("#5B3FD0", "#A855F7", "#FFFFFF", "OFFICIAL", "SELECT", "HONORS")) },
  { key: "emerald-jury", name: "Emerald Jury Seal", src: svgToDataUri(makeRosetteSealSvg("#0F766E", "#34D399", "#05261F", "CERTIFIED", "JURY", "MERIT")) },
  { key: "crimson-winner", name: "Crimson Gala Ribbon", src: svgToDataUri(makeRosetteSealSvg("#9F1239", "#F59E0B", "#FFFBEB", "GRAND", "GALA", "PRIZE")) },
  { key: "platinum-seal", name: "Platinum Minimal Seal", src: svgToDataUri(makeMinimalSealSvg("#CBD5E1")) },
  { key: "star-crest", name: "Gold Starlight Crest", src: svgToDataUri(makeStarCrestSvg("#E5C158", "#E5C158")) },
] as const;

/* ── Ornate Certificate Full-Canvas Vector Frame Overlay ── */
function makeCertificateFrameSvg(opts: {
  w: number;
  h: number;
  accent: string;
  secondary?: string;
  style: "ornate" | "double" | "deco" | "aurora" | "minimal";
  dividerY?: number;
}): string {
  const { w, h, accent, secondary = accent, style, dividerY = 0 } = opts;
  const divider = dividerY > 0
    ? `<line x1="${w * 0.25}" y1="${dividerY}" x2="${w * 0.46}" y2="${dividerY}" stroke="${accent}" stroke-width="2" opacity="0.7"/>
       <polygon points="${w / 2},${dividerY - 8} ${w / 2 + 8},${dividerY} ${w / 2},${dividerY + 8} ${w / 2 - 8},${dividerY}" fill="${accent}"/>
       <line x1="${w * 0.54}" y1="${dividerY}" x2="${w * 0.75}" y2="${dividerY}" stroke="${accent}" stroke-width="2" opacity="0.7"/>`
    : "";

  const cornerOrnaments = (len: number) => `
    <path d="M58 ${58 + len} L58 58 L${58 + len} 58" fill="none" stroke="${accent}" stroke-width="5"/>
    <path d="M${w - 58} ${58 + len} L${w - 58} 58 L${w - 58 - len} 58" fill="none" stroke="${accent}" stroke-width="5"/>
    <path d="M58 ${h - 58 - len} L58 ${h - 58} L${58 + len} ${h - 58}" fill="none" stroke="${accent}" stroke-width="5"/>
    <path d="M${w - 58} ${h - 58 - len} L${w - 58} ${h - 58} L${w - 58 - len} ${h - 58}" fill="none" stroke="${accent}" stroke-width="5"/>
  `;

  if (style === "deco") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <rect x="34" y="34" width="${w - 68}" height="${h - 68}" fill="none" stroke="${accent}" stroke-width="5"/>
      <rect x="52" y="52" width="${w - 104}" height="${h - 104}" fill="none" stroke="${accent}" stroke-width="2" opacity="0.75"/>
      <path d="M52 140 L140 52 M${w - 52} 140 L${w - 140} 52 M52 ${h - 140} L140 ${h - 52} M${w - 52} ${h - 140} L${w - 140} ${h - 52}" stroke="${accent}" stroke-width="4"/>
      <path d="M52 170 L170 52 M${w - 52} 170 L${w - 170} 52 M52 ${h - 170} L170 ${h - 52} M${w - 52} ${h - 170} L${w - 170} ${h - 52}" stroke="${accent}" stroke-width="1.5" opacity="0.6"/>
      ${divider}
    </svg>`;
  }

  if (style === "aurora") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <defs>
        <linearGradient id="afg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${accent}"/>
          <stop offset="50%" stop-color="${secondary}"/>
          <stop offset="100%" stop-color="#38BDF8"/>
        </linearGradient>
      </defs>
      <rect x="36" y="36" width="${w - 72}" height="${h - 72}" rx="20" fill="none" stroke="url(#afg)" stroke-width="5"/>
      <rect x="58" y="58" width="${w - 116}" height="${h - 116}" rx="12" fill="none" stroke="url(#afg)" stroke-width="1.5" stroke-dasharray="10 8" opacity="0.65"/>
      <line x1="120" y1="84" x2="${w - 120}" y2="84" stroke="url(#afg)" stroke-width="2" opacity="0.55"/>
      <line x1="120" y1="${h - 84}" x2="${w - 120}" y2="${h - 84}" stroke="url(#afg)" stroke-width="2" opacity="0.55"/>
      ${divider}
    </svg>`;
  }

  if (style === "minimal") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <rect x="44" y="44" width="${w - 88}" height="${h - 88}" fill="none" stroke="${accent}" stroke-width="2.5"/>
      <rect x="60" y="60" width="${w - 120}" height="${h - 120}" fill="none" stroke="${accent}" stroke-width="1" opacity="0.5"/>
      <rect x="110" y="96" width="${w - 220}" height="2" fill="${accent}" opacity="0.25"/>
      ${cornerOrnaments(46)}
      ${divider}
    </svg>`;
  }

  if (style === "double") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      <rect x="34" y="34" width="${w - 68}" height="${h - 68}" fill="none" stroke="${accent}" stroke-width="6"/>
      <rect x="50" y="50" width="${w - 100}" height="${h - 100}" fill="none" stroke="${accent}" stroke-width="2"/>
      <rect x="62" y="62" width="${w - 124}" height="${h - 124}" fill="none" stroke="${accent}" stroke-width="1" stroke-dasharray="6 4" opacity="0.7"/>
      <circle cx="58" cy="58" r="10" fill="${accent}"/><circle cx="${w - 58}" cy="58" r="10" fill="${accent}"/>
      <circle cx="58" cy="${h - 58}" r="10" fill="${accent}"/><circle cx="${w - 58}" cy="${h - 58}" r="10" fill="${accent}"/>
      ${divider}
    </svg>`;
  }

  // "ornate" default
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <defs>
      <linearGradient id="ofg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${accent}"/>
        <stop offset="50%" stop-color="${secondary}"/>
        <stop offset="100%" stop-color="${accent}"/>
      </linearGradient>
    </defs>
    <rect x="32" y="32" width="${w - 64}" height="${h - 64}" fill="none" stroke="url(#ofg)" stroke-width="7"/>
    <rect x="50" y="50" width="${w - 100}" height="${h - 100}" fill="none" stroke="url(#ofg)" stroke-width="2"/>
    <rect x="68" y="68" width="${w - 136}" height="${h - 136}" fill="none" stroke="${accent}" stroke-width="1.2" opacity="0.55"/>
    ${cornerOrnaments(86)}
    <polygon points="88,88 100,100 88,112 76,100" fill="${accent}"/>
    <polygon points="${w - 88},88 ${w - 76},100 ${w - 88},112 ${w - 100},100" fill="${accent}"/>
    <polygon points="88,${h - 88} 100,${h - 100} 88,${h - 112} 76,${h - 100}" fill="${accent}"/>
    <polygon points="${w - 88},${h - 88} ${w - 76},${h - 100} ${w - 88},${h - 112} ${w - 100},${h - 100}" fill="${accent}"/>
    <line x1="150" y1="${h - 210}" x2="430" y2="${h - 210}" stroke="${accent}" stroke-width="1.5" opacity="0.6"/>
    <line x1="${w - 430}" y1="${h - 210}" x2="${w - 150}" y2="${h - 210}" stroke="${accent}" stroke-width="1.5" opacity="0.6"/>
    ${divider}
  </svg>`;
}

export interface CertificateTemplatePreset {
  id: string;
  name: string;
  subtitle: string;
  swatch: string;
  accent: string;
  lightSwatch?: boolean;
  buildScene: (w: number, h: number, awardHeading?: string) => CanvasScene;
}

function makeCertTextScene(opts: {
  w: number;
  h: number;
  background: CanvasBackground;
  frameStyle: "ornate" | "double" | "deco" | "aurora" | "minimal";
  accent: string;
  secondary?: string;
  titleColor: string;
  primaryText: string;
  mutedText: string;
  heading: string;
  subheading: string;
  sealSrc: string;
  frame?: CanvasFrame;
}): CanvasScene {
  const { w, h, background, frameStyle, accent, secondary, titleColor, primaryText, mutedText, heading, subheading, sealSrc, frame = { width: 0, color: accent, style: "solid" } } = opts;
  const cx = w / 2;
  const centered = (frac: number) => ({ x: cx - (w * frac) / 2, width: w * frac });

  const frameOverlay = svgToDataUri(makeCertificateFrameSvg({ w, h, accent, secondary, style: frameStyle, dividerY: h * 0.31 }));
  const elements: CanvasElement[] = [
    { id: newElementId(), type: "image", x: 0, y: 0, width: w, height: h, rotation: 0, src: frameOverlay },
    { id: newElementId(), type: "text", ...centered(0.82), y: h * 0.11, rotation: 0, text: "{{festivalName}}", fontFamily: CREATIVE_FONT_OPTIONS[7].value, fontSize: 22, fill: accent, bold: true, italic: false, underline: false, align: "center", letterSpacing: 6 },
    { id: newElementId(), type: "text", ...centered(0.86), y: h * 0.17, rotation: 0, text: heading, fontFamily: CREATIVE_FONT_OPTIONS[3].value, fontSize: 54, fill: titleColor, bold: true, italic: false, underline: false, align: "center", letterSpacing: 4 },
    { id: newElementId(), type: "text", ...centered(0.75), y: h * 0.25, rotation: 0, text: subheading, fontFamily: CREATIVE_FONT_OPTIONS[2].value, fontSize: 24, fill: mutedText, bold: false, italic: true, underline: false, align: "center", letterSpacing: 1 },
    { id: newElementId(), type: "text", ...centered(0.72), y: h * 0.35, rotation: 0, text: "THIS OFFICIAL CERTIFICATE IS PROUDLY PRESENTED TO", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: 18, fill: mutedText, bold: true, italic: false, underline: false, align: "center", letterSpacing: 3 },
    { id: newElementId(), type: "text", ...centered(0.82), y: h * 0.42, rotation: 0, text: "{{projectTitle}}", fontFamily: CREATIVE_FONT_OPTIONS[2].value, fontSize: 66, fill: primaryText, bold: true, italic: true, underline: false, align: "center", letterSpacing: 0 },
    { id: newElementId(), type: "text", ...centered(0.74), y: h * 0.55, rotation: 0, text: "Directed / Created by {{creatorName}} — honored as {{status}}", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: 22, fill: accent, bold: true, italic: false, underline: false, align: "center", letterSpacing: 1 },
    { id: newElementId(), type: "text", ...centered(0.7), y: h * 0.61, rotation: 0, text: "in recognition of excellence in {{category}} at {{festivalName}}.", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: 20, fill: mutedText, bold: false, italic: false, underline: false, align: "center", letterSpacing: 0 },
    { id: newElementId(), type: "image", x: cx - 95, y: h * 0.69, width: 190, height: 205, rotation: 0, src: sealSrc },
    { id: newElementId(), type: "text", x: w * 0.1, y: h * 0.835, width: 320, rotation: 0, text: "{{date}}", fontFamily: CREATIVE_FONT_OPTIONS[8].value, fontSize: 22, fill: primaryText, bold: true, italic: false, underline: false, align: "center", letterSpacing: 1 },
    { id: newElementId(), type: "text", x: w * 0.1, y: h * 0.885, width: 320, rotation: 0, text: "DATE OF ISSUE", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: 13, fill: mutedText, bold: true, italic: false, underline: false, align: "center", letterSpacing: 2.5 },
    { id: newElementId(), type: "text", x: w * 0.7, y: h * 0.825, width: 320, rotation: 0, text: "Festival Director", fontFamily: CREATIVE_FONT_OPTIONS[2].value, fontSize: 30, fill: primaryText, bold: true, italic: true, underline: false, align: "center", letterSpacing: 0 },
    { id: newElementId(), type: "text", x: w * 0.7, y: h * 0.885, width: 320, rotation: 0, text: "AUTHORIZED SIGNATURE", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: 13, fill: mutedText, bold: true, italic: false, underline: false, align: "center", letterSpacing: 2.5 },
  ];

  return { width: w, height: h, background, frame, elements };
}

export const CERTIFICATE_TEMPLATES: readonly CertificateTemplatePreset[] = [
  {
    id: "royal-gold-gala",
    name: "Royal Gold Gala",
    subtitle: "Obsidian & foil gold",
    swatch: "linear-gradient(135deg,#090B14 0%,#171329 70%,#D4AF37 100%)",
    accent: "#E5C158",
    buildScene: (w, h, heading = "CERTIFICATE OF EXCELLENCE") =>
      makeCertTextScene({
        w, h,
        background: { mode: "gradient", color: "#090B14", gradientFrom: "#090B14", gradientTo: "#18132B", image: null },
        frameStyle: "ornate",
        accent: "#D4AF37",
        secondary: "#F8E192",
        titleColor: "#F6DF90",
        primaryText: "#FFFFFF",
        mutedText: "#CBD5E1",
        heading,
        subheading: "International Jury Award Recognition",
        sealSrc: OFFICIAL_SEALS[0].src,
      }),
  },
  {
    id: "ivory-heritage",
    name: "Ivory Heritage",
    subtitle: "Classic parchment crest",
    swatch: "linear-gradient(135deg,#FFFDF5 0%,#F2E4BE 75%,#9C710C 100%)",
    accent: "#A6760E",
    lightSwatch: true,
    buildScene: (w, h, heading = "CERTIFICATE OF AWARD") =>
      makeCertTextScene({
        w, h,
        background: { mode: "gradient", color: "#FFFDF5", gradientFrom: "#FFFDF5", gradientTo: "#F2E5C3", image: null },
        frameStyle: "double",
        accent: "#A6760E",
        secondary: "#D4AF37",
        titleColor: "#1E1608",
        primaryText: "#1E293B",
        mutedText: "#5C513D",
        heading,
        subheading: "Official Distinction & Archival Seal",
        sealSrc: OFFICIAL_SEALS[0].src,
      }),
  },
  {
    id: "aurora-prestige",
    name: "Aurora Prestige",
    subtitle: "Futuristic violet & cyan",
    swatch: "linear-gradient(135deg,#0B0720 0%,#4C1D95 55%,#38BDF8 100%)",
    accent: "#A855F7",
    buildScene: (w, h, heading = "OFFICIAL SELECTION") =>
      makeCertTextScene({
        w, h,
        background: { mode: "gradient", color: "#0B0720", gradientFrom: "#0B0720", gradientTo: "#1F1147", image: null },
        frameStyle: "aurora",
        accent: "#A855F7",
        secondary: "#E879F9",
        titleColor: "#F5F3FF",
        primaryText: "#FFFFFF",
        mutedText: "#C4B5FD",
        heading,
        subheading: "Selected for Global Festival Screening",
        sealSrc: OFFICIAL_SEALS[1].src,
      }),
  },
  {
    id: "emerald-diplomatic",
    name: "Emerald Diplomatic",
    subtitle: "Forest green & gold",
    swatch: "linear-gradient(135deg,#05211A 0%,#0E3F31 72%,#E3C167 100%)",
    accent: "#34D399",
    buildScene: (w, h, heading = "CERTIFICATE OF MERIT") =>
      makeCertTextScene({
        w, h,
        background: { mode: "gradient", color: "#05211A", gradientFrom: "#05211A", gradientTo: "#0D3B2F", image: null },
        frameStyle: "ornate",
        accent: "#DFC06A",
        secondary: "#F5E29C",
        titleColor: "#F7E6A8",
        primaryText: "#FFFFFF",
        mutedText: "#B7E4D6",
        heading,
        subheading: "Honoring Creative Mastery & Craft",
        sealSrc: OFFICIAL_SEALS[2].src,
      }),
  },
  {
    id: "crimson-velvet",
    name: "Crimson Velvet",
    subtitle: "Burgundy red gala",
    swatch: "linear-gradient(135deg,#24060E 0%,#4F1121 72%,#F59E0B 100%)",
    accent: "#F59E0B",
    buildScene: (w, h, heading = "GRAND JURY WINNER") =>
      makeCertTextScene({
        w, h,
        background: { mode: "gradient", color: "#24060E", gradientFrom: "#24060E", gradientTo: "#46101E", image: null },
        frameStyle: "ornate",
        accent: "#E5B94C",
        secondary: "#FDE68A",
        titleColor: "#FDE68A",
        primaryText: "#FFFFFF",
        mutedText: "#F2C6CE",
        heading,
        subheading: "Premier Gala Trophy Recognition",
        sealSrc: OFFICIAL_SEALS[3].src,
      }),
  },
  {
    id: "platinum-minimal",
    name: "Platinum Minimal",
    subtitle: "Clean Swiss editorial",
    swatch: "linear-gradient(135deg,#FFFFFF 0%,#E2E8F0 75%,#334155 100%)",
    accent: "#334155",
    lightSwatch: true,
    buildScene: (w, h, heading = "CERTIFICATE OF HONOR") =>
      makeCertTextScene({
        w, h,
        background: { mode: "gradient", color: "#FFFFFF", gradientFrom: "#FFFFFF", gradientTo: "#ECF0F5", image: null },
        frameStyle: "minimal",
        accent: "#1E293B",
        titleColor: "#0F172A",
        primaryText: "#0F172A",
        mutedText: "#64748B",
        heading,
        subheading: "Official Verified Archive Edition",
        sealSrc: svgToDataUri(makeMinimalSealSvg("#1E293B")),
      }),
  },
  {
    id: "art-deco-cinema",
    name: "Art Deco Cinema",
    subtitle: "Gatsby geometric gold",
    swatch: "linear-gradient(135deg,#101116 0%,#262115 72%,#EAB308 100%)",
    accent: "#EAB308",
    buildScene: (w, h, heading = "BEST FEATURE AWARD") =>
      makeCertTextScene({
        w, h,
        background: { mode: "gradient", color: "#101116", gradientFrom: "#0E0F14", gradientTo: "#241F13", image: null },
        frameStyle: "deco",
        accent: "#EAB308",
        secondary: "#FEF08A",
        titleColor: "#FEF08A",
        primaryText: "#FFFFFF",
        mutedText: "#D6D3D1",
        heading,
        subheading: "Golden Era Cinematic Achievement",
        sealSrc: OFFICIAL_SEALS[5].src,
      }),
  },
  {
    id: "midnight-participation",
    name: "Midnight Prestige",
    subtitle: "Deep sapphire silver",
    swatch: "linear-gradient(135deg,#070D1F 0%,#142347 75%,#93C5FD 100%)",
    accent: "#60A5FA",
    buildScene: (w, h, heading = "CERTIFICATE OF PARTICIPATION") =>
      makeCertTextScene({
        w, h,
        background: { mode: "gradient", color: "#070D1F", gradientFrom: "#070D1F", gradientTo: "#132245", image: null },
        frameStyle: "minimal",
        accent: "#93C5FD",
        titleColor: "#E0F2FE",
        primaryText: "#FFFFFF",
        mutedText: "#94A3B8",
        heading,
        subheading: "Official Commendation of Entry",
        sealSrc: OFFICIAL_SEALS[4].src,
      }),
  },
] as const;

export const CERTIFICATE_AWARD_PRESETS = [
  "CERTIFICATE OF EXCELLENCE",
  "GRAND JURY WINNER",
  "OFFICIAL SELECTION",
  "BEST DIRECTOR AWARD",
  "JURY SPECIAL MENTION",
  "OFFICIAL NOMINEE",
  "OFFICIAL FINALIST",
  "HONORABLE MENTION",
  "CERTIFICATE OF PARTICIPATION",
] as const;

/* ── Poster & Ad Design Presets (Winner, Nominee, Premiere, Tickets, etc.) ── */
export interface PosterDesignPreset {
  id: string;
  label: string;
  badge: string;
  swatch: string;
  build: (w: number, h: number) => { background: CanvasBackground; frame: CanvasFrame; elements: CanvasElement[] };
}

function makeCentered(w: number, frac: number) {
  return { x: w / 2 - (w * frac) / 2, width: w * frac };
}

export const POSTER_DESIGN_PRESETS: readonly PosterDesignPreset[] = [
  {
    id: "winner-spotlight",
    label: "Winner Spotlight",
    badge: "Winner",
    swatch: "linear-gradient(135deg,#09090F 0%,#2D2006 60%,#E5C158 100%)",
    build: (w, h) => ({
      background: { mode: "gradient", color: "#09090F", gradientFrom: "#09090F", gradientTo: "#2B1E05", image: null },
      frame: { width: Math.round(Math.min(w, h) * 0.012), color: "#D4AF37", style: "solid" },
      elements: [
        { id: newElementId(), type: "image", x: w / 2 - Math.min(w, h) * 0.14, y: h * 0.08, width: Math.min(w, h) * 0.28, height: Math.min(w, h) * 0.3, rotation: 0, src: OFFICIAL_SEALS[0].src },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.84), y: h * 0.39, rotation: 0, text: "AWARD WINNER", fontFamily: CREATIVE_FONT_OPTIONS[5].value, fontSize: Math.round(Math.min(w, h) * 0.095), fill: "#F6DF90", bold: true, italic: false, underline: false, align: "center", letterSpacing: 6 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.86), y: h * 0.54, rotation: 0, text: "YOUR PROJECT TITLE", fontFamily: CREATIVE_FONT_OPTIONS[2].value, fontSize: Math.round(Math.min(w, h) * 0.056), fill: "#FFFFFF", bold: true, italic: true, underline: false, align: "center", letterSpacing: 1 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.8), y: h * 0.66, rotation: 0, text: "BEST INDEPENDENT FILM • 2026", fontFamily: CREATIVE_FONT_OPTIONS[7].value, fontSize: Math.round(Math.min(w, h) * 0.025), fill: "#D4AF37", bold: true, italic: false, underline: false, align: "center", letterSpacing: 4 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.78), y: h * 0.82, rotation: 0, text: "STREAMING & TICKETS ON BOXOFFICEZONE", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: Math.round(Math.min(w, h) * 0.018), fill: "#CBD5E1", bold: true, italic: false, underline: false, align: "center", letterSpacing: 3 },
      ],
    }),
  },
  {
    id: "aurora-selection",
    label: "Official Selection",
    badge: "Selection",
    swatch: "linear-gradient(135deg,#0C0720 0%,#4C1D95 55%,#38BDF8 100%)",
    build: (w, h) => ({
      background: { mode: "gradient", color: "#0C0720", gradientFrom: "#0B0720", gradientTo: "#2B115A", image: null },
      frame: { width: Math.round(Math.min(w, h) * 0.01), color: "#A855F7", style: "solid" },
      elements: [
        { id: newElementId(), type: "text", ...makeCentered(w, 0.84), y: h * 0.14, rotation: 0, text: "OFFICIAL SELECTION • 2026", fontFamily: CREATIVE_FONT_OPTIONS[7].value, fontSize: Math.round(Math.min(w, h) * 0.024), fill: "#38BDF8", bold: true, italic: false, underline: false, align: "center", letterSpacing: 5 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.9), y: h * 0.28, rotation: 0, text: "FESTIVAL PREMIERE", fontFamily: CREATIVE_FONT_OPTIONS[3].value, fontSize: Math.round(Math.min(w, h) * 0.068), fill: "#FFFFFF", bold: true, italic: false, underline: false, align: "center", letterSpacing: 3 },
        { id: newElementId(), type: "image", x: w / 2 - Math.min(w, h) * 0.13, y: h * 0.44, width: Math.min(w, h) * 0.26, height: Math.min(w, h) * 0.28, rotation: 0, src: OFFICIAL_SEALS[1].src },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.84), y: h * 0.78, rotation: 0, text: "SELECTED FROM WORLDWIDE SUBMISSIONS", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: Math.round(Math.min(w, h) * 0.02), fill: "#E9D5FF", bold: true, italic: false, underline: false, align: "center", letterSpacing: 3 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.75), y: h * 0.86, rotation: 0, text: "BOXOFFICEZONE.COM", fontFamily: CREATIVE_FONT_OPTIONS[8].value, fontSize: Math.round(Math.min(w, h) * 0.018), fill: "#38BDF8", bold: true, italic: false, underline: false, align: "center", letterSpacing: 4 },
      ],
    }),
  },
  {
    id: "world-premiere",
    label: "World Premiere",
    badge: "Premiere",
    swatch: "linear-gradient(135deg,#18040B 0%,#6B1028 65%,#F59E0B 100%)",
    build: (w, h) => ({
      background: { mode: "gradient", color: "#18040B", gradientFrom: "#140309", gradientTo: "#5A0E22", image: null },
      frame: { width: Math.round(Math.min(w, h) * 0.008), color: "#F59E0B", style: "solid" },
      elements: [
        { id: newElementId(), type: "text", ...makeCentered(w, 0.8), y: h * 0.14, rotation: 0, text: "GLOBAL RED CARPET EVENT", fontFamily: CREATIVE_FONT_OPTIONS[7].value, fontSize: Math.round(Math.min(w, h) * 0.02), fill: "#FDE68A", bold: true, italic: false, underline: false, align: "center", letterSpacing: 5 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.88), y: h * 0.3, rotation: 0, text: "WORLD PREMIERE", fontFamily: CREATIVE_FONT_OPTIONS[5].value, fontSize: Math.round(Math.min(w, h) * 0.11), fill: "#FFFFFF", bold: true, italic: false, underline: false, align: "center", letterSpacing: 4 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.82), y: h * 0.56, rotation: 0, text: "NOVEMBER 14 • 7:30 PM", fontFamily: CREATIVE_FONT_OPTIONS[2].value, fontSize: Math.round(Math.min(w, h) * 0.044), fill: "#FCD34D", bold: true, italic: true, underline: false, align: "center", letterSpacing: 2 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.78), y: h * 0.76, rotation: 0, text: "LIMITED SEATS • RESERVE NOW", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: Math.round(Math.min(w, h) * 0.022), fill: "#FECDD3", bold: true, italic: false, underline: false, align: "center", letterSpacing: 3 },
      ],
    }),
  },
  {
    id: "nominee-editorial",
    label: "Nominee Card",
    badge: "Nominee",
    swatch: "linear-gradient(135deg,#0E131F 0%,#1E293B 70%,#CBD5E1 100%)",
    build: (w, h) => ({
      background: { mode: "gradient", color: "#0E131F", gradientFrom: "#0C111C", gradientTo: "#1E293B", image: null },
      frame: { width: Math.round(Math.min(w, h) * 0.008), color: "#94A3B8", style: "solid" },
      elements: [
        { id: newElementId(), type: "text", ...makeCentered(w, 0.8), y: h * 0.16, rotation: 0, text: "OFFICIALLY NOMINATED", fontFamily: CREATIVE_FONT_OPTIONS[7].value, fontSize: Math.round(Math.min(w, h) * 0.022), fill: "#94A3B8", bold: true, italic: false, underline: false, align: "center", letterSpacing: 5 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.86), y: h * 0.28, rotation: 0, text: "FINALIST", fontFamily: CREATIVE_FONT_OPTIONS[3].value, fontSize: Math.round(Math.min(w, h) * 0.09), fill: "#F8FAFC", bold: true, italic: false, underline: false, align: "center", letterSpacing: 6 },
        { id: newElementId(), type: "image", x: w / 2 - Math.min(w, h) * 0.11, y: h * 0.45, width: Math.min(w, h) * 0.22, height: Math.min(w, h) * 0.22, rotation: 0, src: OFFICIAL_SEALS[4].src },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.82), y: h * 0.74, rotation: 0, text: "YOUR FILM / CREATOR NAME", fontFamily: CREATIVE_FONT_OPTIONS[2].value, fontSize: Math.round(Math.min(w, h) * 0.042), fill: "#E2E8F0", bold: true, italic: true, underline: false, align: "center", letterSpacing: 1 },
      ],
    }),
  },
  {
    id: "box-office-tickets",
    label: "Tickets Available",
    badge: "Tickets",
    swatch: "linear-gradient(135deg,#041F1A 0%,#065F46 65%,#34D399 100%)",
    build: (w, h) => ({
      background: { mode: "gradient", color: "#041F1A", gradientFrom: "#041D18", gradientTo: "#064E3B", image: null },
      frame: { width: Math.round(Math.min(w, h) * 0.01), color: "#34D399", style: "dashed" },
      elements: [
        { id: newElementId(), type: "text", ...makeCentered(w, 0.84), y: h * 0.18, rotation: 0, text: "PASSES & TICKETS ON SALE", fontFamily: CREATIVE_FONT_OPTIONS[7].value, fontSize: Math.round(Math.min(w, h) * 0.025), fill: "#6EE7B7", bold: true, italic: false, underline: false, align: "center", letterSpacing: 4 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.9), y: h * 0.34, rotation: 0, text: "BUY TICKETS NOW", fontFamily: CREATIVE_FONT_OPTIONS[5].value, fontSize: Math.round(Math.min(w, h) * 0.098), fill: "#FFFFFF", bold: true, italic: false, underline: false, align: "center", letterSpacing: 4 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.84), y: h * 0.56, rotation: 0, text: "No Sign-Up Required • Instant QR Entry", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: Math.round(Math.min(w, h) * 0.026), fill: "#D1FAE5", bold: false, italic: false, underline: false, align: "center", letterSpacing: 1 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.8), y: h * 0.78, rotation: 0, text: "BOXOFFICEZONE.COM/TICKETS", fontFamily: CREATIVE_FONT_OPTIONS[8].value, fontSize: Math.round(Math.min(w, h) * 0.02), fill: "#34D399", bold: true, italic: false, underline: false, align: "center", letterSpacing: 3 },
      ],
    }),
  },
  {
    id: "critic-quote",
    label: "Critic / Press Quote",
    badge: "Press",
    swatch: "linear-gradient(135deg,#121212 0%,#26211A 70%,#E5C158 100%)",
    build: (w, h) => ({
      background: { mode: "gradient", color: "#121212", gradientFrom: "#0E0E10", gradientTo: "#242018", image: null },
      frame: { width: 0, color: "#D4AF37", style: "solid" },
      elements: [
        { id: newElementId(), type: "text", ...makeCentered(w, 0.6), y: h * 0.14, rotation: 0, text: "“", fontFamily: CREATIVE_FONT_OPTIONS[2].value, fontSize: Math.round(Math.min(w, h) * 0.14), fill: "#D4AF37", bold: true, italic: false, underline: false, align: "center", letterSpacing: 0 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.84), y: h * 0.34, rotation: 0, text: "A bold, unforgettable work of modern storytelling.", fontFamily: CREATIVE_FONT_OPTIONS[2].value, fontSize: Math.round(Math.min(w, h) * 0.056), fill: "#FFFFFF", bold: true, italic: true, underline: false, align: "center", letterSpacing: 0 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.76), y: h * 0.68, rotation: 0, text: "— FESTIVAL JURY REVIEW", fontFamily: CREATIVE_FONT_OPTIONS[7].value, fontSize: Math.round(Math.min(w, h) * 0.022), fill: "#E5C158", bold: true, italic: false, underline: false, align: "center", letterSpacing: 4 },
      ],
    }),
  },
  {
    id: "final-deadline",
    label: "Final Deadline Alert",
    badge: "Urgent",
    swatch: "linear-gradient(135deg,#240608 0%,#7F1D1D 60%,#F97316 100%)",
    build: (w, h) => ({
      background: { mode: "gradient", color: "#240608", gradientFrom: "#1E0507", gradientTo: "#6D1414", image: null },
      frame: { width: Math.round(Math.min(w, h) * 0.012), color: "#F97316", style: "solid" },
      elements: [
        { id: newElementId(), type: "text", ...makeCentered(w, 0.84), y: h * 0.18, rotation: 0, text: "LAST CHANCE TO SUBMIT", fontFamily: CREATIVE_FONT_OPTIONS[7].value, fontSize: Math.round(Math.min(w, h) * 0.025), fill: "#FDBA74", bold: true, italic: false, underline: false, align: "center", letterSpacing: 5 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.9), y: h * 0.34, rotation: 0, text: "FINAL DEADLINE", fontFamily: CREATIVE_FONT_OPTIONS[5].value, fontSize: Math.round(Math.min(w, h) * 0.105), fill: "#FFFFFF", bold: true, italic: false, underline: false, align: "center", letterSpacing: 4 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.8), y: h * 0.56, rotation: 0, text: "CLOSES IN 48 HOURS", fontFamily: CREATIVE_FONT_OPTIONS[7].value, fontSize: Math.round(Math.min(w, h) * 0.036), fill: "#FED7AA", bold: true, italic: false, underline: false, align: "center", letterSpacing: 3 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.84), y: h * 0.78, rotation: 0, text: "SUBMIT NOW ON BOXOFFICEZONE", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: Math.round(Math.min(w, h) * 0.022), fill: "#FFFFFF", bold: true, italic: false, underline: false, align: "center", letterSpacing: 3 },
      ],
    }),
  },
  {
    id: "call-for-entries",
    label: "Call For Entries",
    badge: "Open",
    swatch: "linear-gradient(135deg,#0B0E24 0%,#3730A3 62%,#EC4899 100%)",
    build: (w, h) => ({
      background: { mode: "gradient", color: "#0B0E24", gradientFrom: "#0B0E24", gradientTo: "#312E81", image: null },
      frame: { width: Math.round(Math.min(w, h) * 0.008), color: "#818CF8", style: "solid" },
      elements: [
        { id: newElementId(), type: "text", ...makeCentered(w, 0.84), y: h * 0.14, rotation: 0, text: "NOW ACCEPTING SUBMISSIONS", fontFamily: CREATIVE_FONT_OPTIONS[7].value, fontSize: Math.round(Math.min(w, h) * 0.022), fill: "#F9A8D4", bold: true, italic: false, underline: false, align: "center", letterSpacing: 5 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.9), y: h * 0.3, rotation: 0, text: "CALL FOR ENTRIES", fontFamily: CREATIVE_FONT_OPTIONS[5].value, fontSize: Math.round(Math.min(w, h) * 0.095), fill: "#FFFFFF", bold: true, italic: false, underline: false, align: "center", letterSpacing: 4 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.84), y: h * 0.52, rotation: 0, text: "FILMS • SCRIPTS • PHOTOGRAPHY • MUSIC", fontFamily: CREATIVE_FONT_OPTIONS[7].value, fontSize: Math.round(Math.min(w, h) * 0.024), fill: "#C7D2FE", bold: true, italic: false, underline: false, align: "center", letterSpacing: 3 },
        { id: newElementId(), type: "text", ...makeCentered(w, 0.8), y: h * 0.78, rotation: 0, text: "ENTER ON BOXOFFICEZONE", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: Math.round(Math.min(w, h) * 0.02), fill: "#FDE047", bold: true, italic: false, underline: false, align: "center", letterSpacing: 4 },
      ],
    }),
  },
] as const;
