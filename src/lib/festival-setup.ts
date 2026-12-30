import { checkFestivalDateOrder, dayOf } from "./festival-date-rules";

export const festivalSteps = [
  ["details", "Basic information", "Introduce your event to creators and audiences."],
  ["format", "Event format", "Choose how your audience will attend."],
  ["setup", "Event setup", "Set up your venue or screening and submit verification."],
  ["deadlines", "Dates & deadlines", "Set submission rounds and confirm your event schedule."],
  ["categories", "Categories & fees", "Define eligible projects and entry prices."],
  ["submission-form", "Submission form", "Choose what creators need to provide."],
  ["contact", "Contact & media", "Check your contact privacy and add festival artwork."],
  ["publish", "Review & publish", "Preview the listing and choose who can see it."],
] as const;
export type FestivalStep = (typeof festivalSteps)[number][0];
export const providers = ["YouTube", "Vimeo", "Zoom", "Google Meet", "External link"] as const;
export type Provider = (typeof providers)[number];
export type Stream = {
  provider?: Provider;
  url: string;
  kind?: "live" | "recorded";
  starts?: string;
  expires?: string;
  instructions?: string;
};

export function webUrl(value: string, https = false) {
  try {
    const u = new URL(value);
    return !u.username && !u.password && !!u.hostname && (u.protocol === "https:" || (!https && u.protocol === "http:"));
  } catch { return false; }
}

export function resolveStream({ provider = "External link", url }: Stream) {
  const invalid = { error: "Use a valid HTTPS " + provider + " URL.", embed: "", id: "" };
  if (!webUrl(url, true)) return invalid;
  const u = new URL(url);
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const path = u.pathname;
  if (provider === "YouTube") {
    const id = host === "youtu.be" ? path.slice(1) :
      ["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)
        ? (path === "/watch" ? u.searchParams.get("v") : path.match(/^\/(?:embed|live|shorts)\/([\w-]+)\/?$/)?.[1]) : "";
    if (!id || !/^[\w-]{11}$/.test(id)) return invalid;
    return { error: "", embed: "https://www.youtube-nocookie.com/embed/" + id, id };
  }
  if (provider === "Vimeo") {
    const m = host === "player.vimeo.com" ? path.match(/^\/video\/(\d+)\/?$/) :
      host === "vimeo.com" ? path.match(/^\/(\d+)(?:\/([\da-z]+))?\/?$/i) : null;
    if (!m) return invalid;
    const embed = new URL("https://player.vimeo.com/video/" + m[1]);
    const hash = m[2] || u.searchParams.get("h");
    if (hash) embed.searchParams.set("h", hash);
    return { error: "", embed: embed.href, id: m[1] };
  }
  if (provider === "Zoom" && (!/(^|\.)zoom\.(us|com)$/.test(host) || !/^\/(?:j\/\d{9,11}|my\/[\w.-]+)\/?$/.test(path))) return invalid;
  if (provider === "Google Meet" && (host !== "meet.google.com" || !/^\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/.test(path))) return invalid;
  return { error: "", embed: "", id: "" };
}

type VenueLocation = {name:string; address?:string|null; city?:string|null; region?:string|null; postalCode?:string|null; country?:string|null};
export function venueSummary(venues:VenueLocation[]) {
  return venues.map(v=>[v.name,v.address,v.city,v.region,v.postalCode,v.country].map(s=>s?.trim()).filter(Boolean).join(", ")).join("\n");
}

export function streamingUrls(links:unknown) {
  return Array.isArray(links) ? links.map(l=>String(l?.url??"").trim()) : [];
}

export function verificationTarget(mode:string|null, venueNameAddress:string|null, platform:string|null, links:unknown) {
  return JSON.stringify(mode==="physical" ? [mode,venueNameAddress] :
    [mode,platform,platform==="external"?streamingUrls(links):[]]);
}

export function streamProblem(link: Stream) {
  const { error } = resolveStream(link);
  if (error) return error;
  if (!link.starts || !link.expires || !Number.isFinite(Date.parse(link.starts)) || !Number.isFinite(Date.parse(link.expires))) return "Set the access window in UTC.";
  return Date.parse(link.starts) >= Date.parse(link.expires) ? "Access must expire after it opens." : "";
}

export type SetupIssue = { step: FestivalStep; field: string; message: string };
type Schedule = { date: string; endDate?: string; timingFrom: string; timingTo: string; timezone?: string };
type Checklist = {
  name: string; eventYearRunning: string; eventSubTypes: string[]; about: string; promoVideo?: string;
  eventMode?: string | null; onlineAgreementAccepted: boolean; streamingPlatform: string;
  externalStreamLinks: (Stream & { dateIndexes: number[] })[];
  venues: {name: string; address: string; mapUrl: string; assignedDateIndexes: number[]; capacity?: string}[];
  eventDates: Schedule[]; notificationDate: string; resultDate: string;
  submissionOpenDate: string; deadlines: { title: string; date: string }[];
  categories: { name: string }[]; contactEmail: string; contactPhone: string; contactWebsite: string;
  customQuestions?: {label: string; type: string; options: string[]}[];
  socialLinks: Record<string,string>;
};
export function setupIssues(b: Checklist, context: {
  verified: boolean; hosted: boolean; votingStart?: string | Date | null; votingEnd?: string | Date | null;
  acceptsSubmissions: boolean; missingPrice?: number;
}) {
  const issues: SetupIssue[] = [];
  function need(step: FestivalStep, field: string, message: string) { issues.push({step, field, message}); }
  if (!b.name.trim()) need("details", "name", "Enter the event name.");
  if (b.eventYearRunning && !/^[1-9]\d{0,6}$/.test(b.eventYearRunning)) need("details","edition","Use a positive edition number.");
  if (!b.eventSubTypes.length) need("details", "types", "Choose an event type.");
  if (!b.about.trim()) need("details", "about", "Describe your event.");
  if (!b.eventMode) need("format","format","Choose a format.");
  if (b.eventMode === "physical") {
    if (!b.venues.length) need("setup","venues","Add a venue.");
    b.venues.forEach((v,i) => {
      if (!v.name.trim() || !v.address.trim()) need("setup","venue-"+i+(!v.name.trim()?"-name":"-address"), "Enter the name and complete address for venue " + (i+1) + ".");
      if (v.mapUrl && !webUrl(v.mapUrl)) need("setup","map-"+i,"Check the location URL.");
      if (v.capacity && !/^[1-9]\d{0,8}$/.test(v.capacity)) need("setup","capacity-"+i,"Enter a positive seating capacity.");
      if (!v.assignedDateIndexes.length || v.assignedDateIndexes.some(n => !b.eventDates[n])) need("setup","venues","Assign sessions to each venue.");
    });
    if (b.eventDates.some((_,i)=>!b.venues.some(v=>v.assignedDateIndexes.includes(i)))) need("setup","venues","Assign each session to a venue.");
  }
  if (b.eventMode === "online") {
    if (b.streamingPlatform === "external") {
      if (!b.externalStreamLinks.length) need("setup","stream","Add a streaming link.");
      b.externalStreamLinks.forEach((link,i)=>{
        const problem = streamProblem(link);
        if (problem) need("setup","link-"+i,problem);
      });
      if (b.eventDates.some((_,i)=>!b.externalStreamLinks.some(l=>!l.dateIndexes.length || l.dateIndexes.includes(i)))) need("setup","stream","Choose a link for every screening.");
    } else if (!context.hosted) need("setup","stream","Connect Bunny Stream and activate a streaming plan, or choose an external link.");
    if (!b.onlineAgreementAccepted) need("setup","agreement","Confirm online delivery.");
  }
  if (b.eventMode !== "manage_only" && !context.verified) need("setup","verify","Complete event verification.");
  if (!b.submissionOpenDate) need("deadlines","open","Choose the submission opening date.");
  b.deadlines.forEach((d,i)=>{
    if (!d.title.trim() || !d.date) need("deadlines","deadline-"+i+(!d.title.trim()?"-title":"-date"),"Complete deadline " + (i+1) + ".");
  });
  if (!b.deadlines.length) need("deadlines","open","Add the final deadline.");
  if (!b.notificationDate) need("deadlines","notification","Choose the notification date.");
  if (!b.resultDate) need("deadlines","result","Choose the result date.");
  if (!b.eventDates.length) need("deadlines","sessions","Add an event session.");
  b.eventDates.forEach((d,i)=>{
    const time = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!dayOf(d.date) || !time.test(d.timingFrom) || !time.test(d.timingTo) || !d.timezone?.trim()) need("deadlines","session-"+i,"Complete date, time and zone for session " + (i+1) + ".");
    else if ((d.endDate || d.date) < d.date || ((d.endDate || d.date) === d.date && d.timingFrom >= d.timingTo)) need("deadlines","session-"+i,"The session must end after it starts.");
  });
  const problem = checkFestivalDateOrder({ openDate:b.submissionOpenDate, deadlines:b.deadlines, notificationDate:b.notificationDate, eventDates:b.eventDates.flatMap(d=>[d.date,d.endDate]), resultDate:b.resultDate, votingStart:context.votingStart, votingEnd:context.votingEnd });
  if (problem) need("deadlines","open",problem);
  if (context.acceptsSubmissions && !b.categories.some(c=>c.name.trim())) need("categories","category-0","Name at least one submission category.");
  if (context.missingPrice != null && context.missingPrice >= 0) need("categories","category-"+context.missingPrice,"Complete final deadline prices.");
  if (b.customQuestions?.some(q=>!q.label.trim() || (["dropdown","checkbox"].includes(q.type) && !q.options.some(o=>o.trim())))) need("submission-form","questions","Complete your questions and options.");
  if ((!b.contactPhone.trim() && !b.contactEmail.trim()) || (b.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.contactEmail))) need("contact","email","Add a contact phone or valid email.");
  if (b.contactWebsite && !webUrl(b.contactWebsite)) need("contact","website","Check the website URL.");
  if (Object.values(b.socialLinks).some(s=>s&&!webUrl(s))) need("contact","social","Check your social links.");
  if (b.promoVideo && !webUrl(b.promoVideo,true)) need("contact","promo","Use an HTTPS promotional video URL.");
  return issues;
}
