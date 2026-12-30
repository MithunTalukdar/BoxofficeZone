"use client";

import { sharedGet } from "@/lib/sharedGet";
import { preload } from "react-dom";
import { useState, useEffect, useMemo, useRef, Fragment } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { NavSection } from "./types";
import { MembershipBadge } from "@/components/MembershipBadge";
import { QUALIFYING_SELECTION_STATUSES, normalizeSelectionStatusLabel } from "@/lib/submission-status";
import { SkeletonList, SkeletonCard } from "./Skeleton";
import { GlobeArt, MetricArt, SummaryArt } from "./HubArt";
import { downloadResultLetterPdf } from "@/lib/result-letter-pdf";

type RealSubmission = {
  id: string; project: string; festival: string; submitted: string; status: string;
  fee: string; category: string; trackingNumber: string; location: string; festivalLogo: string | null;
};
type RealTicket = {
  id: string; event: string; type: string; status: "Active" | "Expired";
  date: string; time: string; venue: string; price: string; seat: string; free: boolean;
};

// The map's country <path title="..."> attributes use full official-ish
// names (e.g. "United States", "South Korea") — organizers type addresses
// freeform, so common abbreviations/aliases need mapping to those exact
// names or the country silently never lights up on the map.
const COUNTRY_ALIASES: Record<string, string> = {
  "usa": "United States", "us": "United States", "u.s.a.": "United States", "u.s.": "United States",
  "america": "United States", "united states of america": "United States",
  "uk": "United Kingdom", "u.k.": "United Kingdom", "great britain": "United Kingdom", "britain": "United Kingdom", "england": "United Kingdom",
  "uae": "United Arab Emirates", "u.a.e.": "United Arab Emirates",
  "s. korea": "South Korea", "republic of korea": "South Korea", "korea": "South Korea",
  "n. korea": "North Korea", "korea, dprk": "North Korea",
  "russian federation": "Russia",
  "czechia": "Czech Republic",
  "ivory coast": "Côte d'Ivoire",
  "dr congo": "Democratic Republic of Congo", "drc": "Democratic Republic of Congo", "congo-kinshasa": "Democratic Republic of Congo",
  "congo-brazzaville": "Republic of Congo",
  "burma": "Myanmar",
  "macedonia (fyrom)": "Macedonia", "north macedonia": "Macedonia",
  "hong kong sar": "Hong Kong",
};

function normalizeCountryName(country: string): string {
  return COUNTRY_ALIASES[country.trim().toLowerCase()] ?? country.trim();
}

// "Street, City, Country" (the real organizer-form convention) → best-effort
// { city, country } for the map — falls back to treating the whole string as
// the country when there's no comma to split on.
function parseFestivalLocation(location: string): { city: string; country: string } {
  const parts = location.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return { city: "", country: "" };
  if (parts.length === 1) return { city: "", country: normalizeCountryName(parts[0]) };
  return { city: parts[parts.length - 2], country: normalizeCountryName(parts[parts.length - 1]) };
}
type ResultDownload = Omit<RealResult, "certificate" | "posterUrl"> & { hasCertificate: boolean };
type RealResult = {
  id: string; project: string; festival: string; result: string; certificate: string; certificateUrl?: string | null; date: string; posterUrl?: string;
};
type RealProject = {
  id: string; slug: string; title: string; type: string; genre: string[]; runtime: string; year: string;
  category: string[]; status: string; posterUrl: string;
  submissions: number; selections: number; finalists: number; honorableMentions: number; withdrawn: number; notSelected: number;
};

export default function DashboardPanel({
  user,
  isVerified,
  onNavigate,
  onGetVerified,
  memberSince,
  membership,
  canUsePersonalTools = true,
}: {
  user: { name: string; image: string } | null;
  isVerified: boolean;
  onNavigate: (section: NavSection) => void;
  onGetVerified?: () => void;
  memberSince?: string;
  membership?: "Pro" | "Premium";
  canUsePersonalTools?: boolean;
}) {
  // Start the four visible metrics while the dashboard JS is downloading.
  for (const path of ["/api/v1/submissions/me", "/api/v1/submissions/results", "/api/v1/projects/me", "/api/v1/tickets/me"]) {
    preload(path, { as: "fetch", crossOrigin: "anonymous" });
  }
  const [selectedStat, setSelectedStat] = useState<string>("Selections");
  const [selectedCountry, setSelectedCountry] = useState<string>("All");
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);
  const [rawMapSvg, setRawMapSvg] = useState<string>("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [copiedProfileUrl, setCopiedProfileUrl] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);

  // Modal / Selection State
  const [downloadResult, setDownloadResult] = useState<ResultDownload | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const [activePreviewId, setActivePreviewId] = useState<string | null>(null);
  const [downloadType, setDownloadType] = useState<"result" | "certificate">("result");

  // Real dashboard stats data
  const [realSubmissions, setRealSubmissions] = useState<RealSubmission[]>([]);
  const [realResults, setRealResults] = useState<RealResult[]>([]);
  const [realProjects, setRealProjects] = useState<RealProject[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [creatorUsername, setCreatorUsername] = useState<string | null>(null);
  const [tickets, setTickets] = useState<RealTicket[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/v1/submissions/me").then((r) => r.json()),
      fetch("/api/v1/submissions/results").then((r) => r.json()),
      sharedGet("/api/v1/projects/me").then((r) => r.json()),
      sharedGet("/api/v1/tickets/me").then((r) => r.json()),
    ])
      .then(([subs, results, projects, ticketsRes]) => {
        setRealSubmissions(subs.data ?? []);
        setRealResults(results.data ?? []);
        setRealProjects(projects.data ?? []);
        setTickets(ticketsRes.data ?? []);
      })
      .catch(() => {})
      .finally(() => setStatsLoading(false));

    // Prefer the creator's own uploaded profile picture (Manage Profile) over
    // the bare auth-provider avatar, so the same face shows everywhere.
    sharedGet("/api/v1/creator/profile")
      .then((r) => r.json())
      .then((json) => {
        setProfileImage(json?.data?.profileImage || null);
        setCreatorUsername(json?.data?.username || null);
      })
      .catch(() => {
        setProfileImage(null);
        setCreatorUsername(null);
      });
  }, []);

  const avatarUrl = profileImage
    || (user?.image && !user.image.includes("default-avatar.png") ? user.image : null)
    || "/creator-hologram.svg";

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const submittedThisMonth = (s: RealSubmission) => {
    const d = new Date(s.submitted);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  };
  const submissionsThisMonth = realSubmissions.filter(submittedThisMonth).length;
  const qualifyingSelections = realSubmissions.filter((s) =>
    (QUALIFYING_SELECTION_STATUSES as readonly string[]).includes(s.status),
  );
  const decidedResults = realResults.filter((r) => r.result !== "Pending");
  const draftProjects = realProjects.filter((p) => p.status === "Draft");

  const projectPosters: Record<string, string> = {
    "Cyber Horizon": "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=150&h=200&q=80",
    "Echoes of Silence": "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=150&h=200&q=80",
    "Neon Requiem": "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=150&h=200&q=80",
    "Silent Reflections": "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=150&h=200&q=80",
    "The Last Dawn": "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=150&h=200&q=80",
    "Shadow of Doubt": "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=150&h=200&q=80",
    "Starlight Voyage": "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=150&h=200&q=80"
  };

  // Status colours matching ResultsPanel
  const getResultStatusColorClass = (s: string) => {
    switch (s) {
      case "Selected": return "text-[#1cac78]";
      case "Not Selected": return "text-slate-400";
      case "Winner":
      case "Award/Prize Winner": return "text-accent";
      case "Semi-Finalist": return "text-amber-500";
      case "Finalist": return "text-blue-500";
      case "Nominee": return "text-amber-500";
      case "Honorable Mention": return "text-pink-500";
      case "Pending": return "text-slate-500 dark:text-slate-400";
      default: return "text-slate-600 dark:text-slate-350";
    }
  };

  // Pill badge background + border for status badges
  const getResultStatusBadgeClass = (s: string) => {
    switch (s) {
      case "Selected": return "bg-[#1cac78]/10 border border-[#1cac78]/25";
      case "Not Selected": return "bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700";
      case "Winner":
      case "Award/Prize Winner": return "bg-primary/10 border border-primary/25";
      case "Semi-Finalist": return "bg-amber-500/10 border border-amber-500/25";
      case "Finalist": return "bg-blue-500/10 border border-blue-500/25";
      case "Nominee": return "bg-amber-500/10 border border-amber-500/25";
      case "Honorable Mention": return "bg-pink-500/10 border border-pink-500/25";
      case "Pending": return "bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700";
      default: return "bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700";
    }
  };

  // Left accent bar colour matching the result status
  const getResultAccentClass = (s: string) => {
    switch (s) {
      case "Selected": return "bg-[#1cac78]";
      case "Not Selected": return "bg-slate-300 dark:bg-slate-700";
      case "Winner":
      case "Award/Prize Winner": return "bg-primary";
      case "Semi-Finalist": return "bg-amber-500";
      case "Finalist": return "bg-blue-500";
      case "Nominee": return "bg-amber-500";
      case "Honorable Mention": return "bg-pink-500";
      case "Pending": return "bg-slate-300 dark:bg-slate-700";
      default: return "bg-slate-300 dark:bg-slate-700";
    }
  };

  // Small icon glyph matching the result status
  const getResultStatusIcon = (s: string, className = "w-3 h-3") => {
    switch (s) {
      case "Selected":
        return <svg className={className} fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>;
      case "Not Selected":
        return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;
      case "Winner":
      case "Award/Prize Winner":
        return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 15a3 3 0 100-6 3 3 0 000 6zm0 0v6M9 21h6M4 9h16" /></svg>;
      case "Semi-Finalist":
      case "Finalist":
        return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.25 3H6.75A2.25 2.25 0 004.5 5.25v16.5L12 16.5l7.5 5.25V5.25A2.25 2.25 0 0017.25 3z" /></svg>;
      case "Nominee":
        return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2.5" /></svg>;
      case "Honorable Mention":
        return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /></svg>;
      case "Pending":
        return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3" /></svg>;
      default:
        return <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /></svg>;
    }
  };

  const getModalFiles = (item: ResultDownload) => {
    const list = [];
    if (item.result !== "Pending") {
      list.push({
        id: "result-letter",
        name: `Result Letter (${item.result})`,
        type: "pdf" as const,
      });
    }
    if (item.hasCertificate) {
      list.push({
        id: "certificate",
        name: "Official Certificate",
        type: "image" as const,
      });
    }
    return list;
  };

  const certificateExtension = (url: string) => {
    const match = /^data:image\/([a-zA-Z0-9+.-]+)/.exec(url);
    const subtype = match?.[1] ?? "png";
    return subtype === "svg+xml" ? "svg" : subtype;
  };

  const handleDownload = async () => {
    if (selectedFiles.length === 0 || !downloadResult) return;
    setIsDownloading(true);

    const files = getModalFiles(downloadResult);
    const namePrefix = downloadResult.festival.replace(/\s+/g, "_");

    for (const fileId of selectedFiles) {
      const file = files.find((f) => f.id === fileId);
      if (!file) continue;

      if (file.id === "certificate" && downloadResult.certificateUrl) {
        const a = document.createElement("a");
        a.href = downloadResult.certificateUrl;
        a.download = `${namePrefix}_Official_Certificate.${certificateExtension(downloadResult.certificateUrl)}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } else if (file.id === "result-letter") {
        await downloadResultLetterPdf({
          projectTitle: downloadResult.project,
          festivalName: downloadResult.festival,
          result: downloadResult.result,
          date: downloadResult.date,
          submissionId: downloadResult.id,
        });
      }
    }

    setIsDownloading(false);
    setDownloadResult(null);
    setActivePreviewId(null);
  };

  // Real submission geography, derived from the same /api/v1/submissions/me
  // data the stats cards use — one entry per submission with a resolvable
  // festival location.
  const SUBMISSIONS_GEOGRAPHY = useMemo(
    () =>
      realSubmissions
        .map((s) => {
          const { city, country } = parseFestivalLocation(s.location);
          if (!country) return null;
          return { festival: s.festival, festivalLogo: s.festivalLogo, city, country, date: s.submitted, status: s.status, fee: s.fee };
        })
        .filter((s): s is { festival: string; festivalLogo: string | null; city: string; country: string; date: string; status: string; fee: string } => !!s),
    [realSubmissions],
  );

  const allSubmissionCountries = useMemo(() => {
    const countryFrequency = new Map<string, number>();
    for (const s of SUBMISSIONS_GEOGRAPHY) countryFrequency.set(s.country, (countryFrequency.get(s.country) ?? 0) + 1);
    return Array.from(countryFrequency.keys()).sort((a, b) => countryFrequency.get(b)! - countryFrequency.get(a)!);
  }, [SUBMISSIONS_GEOGRAPHY]);
  const primaryCountries = allSubmissionCountries.slice(0, 2);
  const dropdownCountries = allSubmissionCountries.filter(c => !primaryCountries.includes(c));
  const isDropdownActive = dropdownCountries.includes(selectedCountry);

  const filteredSubmissions = selectedCountry === "All"
    ? SUBMISSIONS_GEOGRAPHY
    : SUBMISSIONS_GEOGRAPHY.filter(s => s.country === selectedCountry);

  useEffect(() => {
    if (!mapOpen || rawMapSvg) return;
    fetch("/world.svg")
      .then(res => res.text())
      .then(text => setRawMapSvg(text))
      .catch(err => console.error("Error fetching map SVG:", err));
  }, [mapOpen, rawMapSvg]);

  // Bake the "has-submissions" class directly into the SVG markup instead of
  // patching the live DOM after the fact — the DOM-patch approach let CSS
  // :hover repaints on the highlighted paths race the effect that applied
  // the class, so the highlight would flicker/disappear on hover. Rebuilding
  // the string here means the highlight is part of the markup React renders,
  // not a side effect layered on top of it.
  const mapSvg = useMemo(() => {
    if (!rawMapSvg) return "";
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawMapSvg, "image/svg+xml");
    const svgElement = doc.querySelector("svg");
    if (!svgElement) return "";
    svgElement.setAttribute("width", "100%");
    svgElement.setAttribute("height", "100%");
    svgElement.setAttribute("viewBox", "0 0 1009 666");
    svgElement.classList.add("w-full", "h-full");
    const paths = svgElement.querySelectorAll("path");
    paths.forEach(path => {
      const title = path.getAttribute("title") || "";
      path.removeAttribute("style");
      path.removeAttribute("fill");
      path.classList.add("map-country-path");
      const isSubmitted = allSubmissionCountries.some(c => c.toLowerCase() === title.toLowerCase());
      if (isSubmitted) path.classList.add("has-submissions");
    });
    return svgElement.outerHTML;
  }, [rawMapSvg, allSubmissionCountries]);

  useEffect(() => {
    if (mapRef.current) {
      const paths = mapRef.current.querySelectorAll("path");
      paths.forEach(path => {
        const title = path.getAttribute("title") || "";
        if (selectedCountry === "All") {
          path.classList.remove("selected-country");
        } else if (title.toLowerCase() === selectedCountry.toLowerCase()) {
          path.classList.add("selected-country");
        } else {
          path.classList.remove("selected-country");
        }
      });
    }
  }, [selectedCountry, mapSvg, mapOpen]);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as SVGElement;
    if (target && target.tagName === "path") {
      const title = target.getAttribute("title");
      if (title) {
        const hasSub = SUBMISSIONS_GEOGRAPHY.some(
          s => s.country.toLowerCase() === title.toLowerCase()
        );
        if (hasSub) {
          const match = SUBMISSIONS_GEOGRAPHY.find(
            s => s.country.toLowerCase() === title.toLowerCase()
          );
          if (match) {
            setSelectedCountry(match.country);
            return;
          }
        }
      }
      setSelectedCountry("All");
    }
  };

  const handleMapMouseOver = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as SVGElement;
    if (target && target.tagName === "path") {
      const title = target.getAttribute("title") || "";
      if (title) {
        const hasSub = SUBMISSIONS_GEOGRAPHY.some(
          s => s.country.toLowerCase() === title.toLowerCase()
        );
        if (hasSub) {
          const count = SUBMISSIONS_GEOGRAPHY.filter(
            s => s.country.toLowerCase() === title.toLowerCase()
          ).length;
          setHoveredCountry(`${title} (${count} Submission${count > 1 ? "s" : ""})`);
          return;
        }
      }
    }
    setHoveredCountry(null);
  };

  const handleMapMouseOut = () => {
    setHoveredCountry(null);
  };

  const stats = [
    { label: "Submissions", value: String(realSubmissions.length), delta: `+${submissionsThisMonth} This month` },
    { label: "Selections", value: String(qualifyingSelections.length), delta: `+${qualifyingSelections.filter(submittedThisMonth).length} This month` },
    { label: "Results", value: String(decidedResults.length), delta: `+${realResults.length - decidedResults.length} Upcoming` },
    { label: "Projects", value: String(realProjects.length), delta: `+${draftProjects.length} In Draft` },
  ];

  type Recommendation = {
    id: string;
    slug: string;
    name: string;
    image: string | null;
    eventDate: string;
    deadline: string;
    matchVal: number;
    hasTickets: boolean;
    membership: "Pro" | "Premium" | null;
  };
  const [recommended, setRecommended] = useState<Recommendation[]>([]);
  const [recommendedLoading, setRecommendedLoading] = useState(true);
  const isProOrPremium = membership === "Pro" || membership === "Premium";
  useEffect(() => {
    // No fetch (and nothing to load) when the section itself won't render.
    if (!isProOrPremium) return;
    fetch("/api/v1/creator/recommendations")
      .then((r) => r.json())
      .then((json) => setRecommended(json.data ?? []))
      .catch(() => setRecommended([]))
      .finally(() => setRecommendedLoading(false));
  }, [isProOrPremium]);

  // Announcements Ticker — scheduled/running platform announcements first, then personal alerts
  const [announcements, setAnnouncements] = useState<{ id: string; from: string; text: string; kind: "announcement" | "inbox" }[]>([]);
  useEffect(() => {
    (async () => {
      const [activeRes, notifRes] = await Promise.all([
        fetch("/api/v1/announcements/active", { priority: "low" }),
        sharedGet("/api/v1/notifications?audience=creator"),
      ]);
      const activeJson = await activeRes.json().catch(() => ({ data: [] }));
      const notifJson = await notifRes.json().catch(() => ({ data: [] }));
      setAnnouncements([
        ...(activeJson.data ?? []).map((a: { id: string; from: string; text: string }) => ({ ...a, kind: "announcement" as const })),
        ...(notifJson.data ?? []).map((n: { id: string; from: string; text: string }) => ({ ...n, kind: "inbox" as const })),
      ].slice(0, 5));
    })();
  }, []);
  const [announcementIdx, setAnnouncementIdx] = useState(0);

  useEffect(() => {
    if (announcements.length === 0) return;
    const timer = setInterval(() => {
      setAnnouncementIdx(prev => (prev + 1) % announcements.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [announcements.length]);

  // Promotional Carousel — admin-managed via Admin > Dashboard Features >
  // "Creator Dashboard — Promo Banner" (src/app/api/v1/dashboard-banners).
  const PROMO_GRADIENTS = [
    "from-amber-500 via-orange-600 to-red-600",
    "from-blue-600 via-indigo-700 to-purple-800",
    "from-red-600 via-rose-700 to-pink-800",
  ];
  type PromoBanner = {
    id: string;
    badgeText: string;
    title: string;
    subtitle: string | null;
    metaText: string | null;
    metaHighlight: string | null;
    /** null = admin left the button text blank, so no button is shown. */
    ctaText: string | null;
    url: string;
    external: boolean;
    image: string | null;
  };
  const [promoFestivals, setPromoFestivals] = useState<PromoBanner[]>([]);
  useEffect(() => {
    fetch("/api/v1/dashboard-banners?dashboard=creator", { priority: "low" })
      .then((res) => res.json())
      .then((json) => setPromoFestivals(json.data ?? []))
      .catch(() => {});
  }, []);
  const [promoIdx, setPromoIdx] = useState(0);

  useEffect(() => {
    if (promoFestivals.length === 0) return;
    const timer = setInterval(() => {
      setPromoIdx(prev => (prev + 1) % promoFestivals.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [promoFestivals.length]);

  const [featuredFestivals, setFeaturedFestivals] = useState<{ hasTickets: boolean; id: string; name: string; slug: string; logo: string | null }[]>([]);
  useEffect(() => {
    fetch("/api/v1/featured/festivals", { priority: "low" })
      .then((r) => r.json())
      .then((json) => setFeaturedFestivals(json?.data ?? []))
      .catch(() => setFeaturedFestivals([]));
  }, []);

  const [showMarketing, setShowMarketing] = useState(false);
  const [stickyNote, setStickyNote] = useState("");
  const stickyNoteSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!canUsePersonalTools) return;
    fetch("/api/v1/creator/sticky-note", { priority: "low" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => { if (json?.data?.note) setStickyNote(json.data.note); })
      .catch(() => {});
    return () => {
      if (stickyNoteSaveTimer.current) clearTimeout(stickyNoteSaveTimer.current);
    };
  }, [canUsePersonalTools]);

  // Debounced autosave: only persists once the user has paused typing for a
  // bit, instead of writing to the DB on every keystroke.
  const handleStickyNoteChange = (val: string) => {
    if (!canUsePersonalTools) return;
    setStickyNote(val);
    if (stickyNoteSaveTimer.current) clearTimeout(stickyNoteSaveTimer.current);
    stickyNoteSaveTimer.current = setTimeout(() => {
      fetch("/api/v1/creator/sticky-note", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: val }),
      }).catch(() => {});
    }, 1500);
  };

  return (
    <>
      <div className="hub-grid">
        {/* Left Column - Core Content */}
        <div className="hub-primary">
          {/* Sliding Text Announcement */}
          {announcements.length > 0 && (
          <div className="glass bg-[#e22635]/5 dark:bg-[#e22635]/10 border border-[#e22635]/15 dark:border-[#e22635]/30 rounded-lg p-3.5 flex items-center justify-between gap-3 overflow-hidden shadow-sm">
            <div className="flex items-center gap-3 overflow-hidden flex-1">
              <span className="shrink-0 inline-flex items-center gap-1 bg-red text-white text-[9px] font-black px-2 py-1 rounded uppercase tracking-widest shadow-sm">
                <span className="animate-pulse">●</span> {announcements[announcementIdx]?.kind === "announcement" ? "Announcement" : "Alert"}
              </span>
              <div className="flex-1 min-w-0 relative h-5">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={announcements[announcementIdx]?.id ?? announcementIdx}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="absolute text-xs font-bold text-slate-800 dark:text-slate-200 truncate w-full"
                  >
                    <span className="text-accent dark:text-[#38bdf8] uppercase text-[10px] font-black mr-1.5">[{announcements[announcementIdx].from}]:</span>
                    {announcements[announcementIdx].text}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Platform announcements never appear in the inbox, so "View All"
                  would open a page that doesn't contain the message shown. */}
              {announcements[announcementIdx]?.kind === "inbox" && (
                <button
                  onClick={() => onNavigate("alerts")}
                  className="px-2.5 py-1 rounded bg-primary/10 text-accent text-[10px] font-black uppercase tracking-wider hover:bg-primary/20 transition-colors"
                >
                  View All
                </button>
              )}
              <button
                onClick={() => setAnnouncementIdx(prev => (prev - 1 + announcements.length) % announcements.length)}
                className="p-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7" /></svg>
              </button>
              <button
                onClick={() => setAnnouncementIdx(prev => (prev + 1) % announcements.length)}
                className="p-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
          </div>
          )}

          {/* Welcome Header */}
          <div className="hub-welcome">
            <div className="flex flex-col sm:flex-row items-stretch gap-0 flex-1">
              <div className="hub-avatar">
                <img
                  src={avatarUrl}
                  alt={user?.name || "Creator"}
                  className={avatarUrl === "/creator-hologram.svg" ? "hologram" : "portrait"}
                  onError={(e) => {
                    e.currentTarget.className = "hologram";
                    e.currentTarget.src = "/creator-hologram.svg";
                  }}
                />
              </div>
              <div className="hub-greeting">
                <p className="text-xs font-bold text-accent uppercase tracking-widest mb-1 flex items-center gap-2 flex-wrap">
                  <span>Creator Zone</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 normal-case tracking-normal">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live
                  </span>
                  <span className="text-slate-400 dark:text-slate-500 font-semibold normal-case">
                    · Member Since {memberSince || new Date().getFullYear()}
                  </span>
                </p>
                <h1 className="font-serif text-2xl font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                  <span>Welcome, {user?.name?.split(" ")[0] ?? "Creator"}</span>
                  {isVerified ? (
                    <span className="inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/20 shrink-0">
                      <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => (onGetVerified ? onGetVerified() : onNavigate("edit-profile"))}
                      className="inline-flex items-center gap-1 bg-primary/10 hover:bg-primary/20 text-accent text-xs font-bold px-2.5 py-0.5 rounded-full border border-primary/20 shrink-0 transition-colors"
                    >
                      <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      Get Verified
                    </button>
                  )}
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Here is an overview of your activity and personalized insights.
                </p>
                <div className="hub-profile">
                  <div className="flex items-center gap-2 max-w-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg p-1 pr-1.5 pl-3 flex-1 min-w-0">
                    <span className="text-[10px] text-slate-400 dark:text-slate-400 font-bold select-all flex-1">
                      boxofficezone.com/creators/<wbr />{creatorUsername || "profile"}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!creatorUsername) { onNavigate("edit-profile"); return; }
                        const profileUrl = `${window.location.origin}/creators/${creatorUsername || "profile"}`;
                        try {
                          await navigator.clipboard.writeText(profileUrl);
                        } catch {
                          window.prompt("Copy your profile link", profileUrl);
                          return;
                        }
                        setCopiedProfileUrl(true);
                        setTimeout(() => setCopiedProfileUrl(false), 2000);
                      }}
                      title={creatorUsername ? "Copy profile link" : "Set up your creator profile"}
                      className="shrink-0 flex items-center gap-1 px-3 py-1.5 bg-primary hover:bg-primary/90 text-white rounded-md text-[10px] font-black uppercase tracking-wider transition-all"
                    >
                      {copiedProfileUrl ? (
                        <>
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                          Copied
                        </>
                      ) : (
                        <>
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3" />
                          </svg>
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <a
                    href={creatorUsername ? `/creators/${creatorUsername}` : "/creator-dashboard?section=edit-profile"}
                    target={creatorUsername ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-xs font-bold transition-all border border-slate-200 dark:border-slate-800/80 flex items-center gap-1.5"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    View Profile
                  </a>
                </div>
              </div>
            </div>
            {membership && (
              <div className="p-6 flex items-center justify-start sm:justify-end shrink-0">
                <MembershipBadge membership={membership} size="lg" />
              </div>
            )}
          </div>

          {/* Stats Grid */}
          <div className="hub-metrics">
            {stats.map((s, idx) => {
              const isSelected = selectedStat === s.label;
              return (
                <button
                  key={s.label}
                  onClick={() => setSelectedStat(s.label)}
                  aria-pressed={isSelected}
                >
                  <MetricArt index={idx} />
                  {isSelected && (
                    <div className="metric-dot" />
                  )}
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider mb-2 pr-4">{s.label}</p>
                  <strong>{s.value}</strong>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">{s.delta}</p>
                  <div className="metric-accent" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          {/* Selected Stat Details Section */}
          {selectedStat === "Selections" && (
            <div className="hub-summary">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Selections Summary</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Summary of Recent Selections</p>
                </div>
                <SummaryArt />
                <button
                  onClick={() => onNavigate("submissions")}
                  className="btn-ghost text-xs px-3 py-1.5 flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  View All
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>



              <div className="space-y-3">
                {statsLoading ? (
                  <span className="sr-only">Loading selections</span>
                ) : qualifyingSelections.length === 0 ? (
                  <span className="sr-only">No selections yet.</span>
                ) : (
                  qualifyingSelections.slice(0, 5).map((s) => {
                    const logo = s.festivalLogo;
                    return (
                      <div key={s.id} className="flex items-center justify-between py-3 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                        <div className="flex items-center gap-3">
                          {logo ? (
                            <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 border border-slate-100 dark:border-slate-800 bg-white">
                              <img src={logo} alt={s.festival} className="w-full h-full object-cover" />
                            </div>
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-[#1cac78]/8 dark:bg-[#1cac78]/15 flex items-center justify-center shrink-0">
                              <svg className="w-4.5 h-4.5 text-[#1cac78]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                              </svg>
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-bold text-slate-800 dark:text-white">{s.festival}</p>
                            <p className="text-[11px] text-slate-400">{s.project} · {s.category}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#1cac78]/10 text-[#1cac78]">{normalizeSelectionStatusLabel(s.status)}</span>
                          <p className="text-[10px] text-slate-400 mt-1">{s.submitted}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {selectedStat === "Submissions" && (
            <div className="glass rounded-lg p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Submissions Summary</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Quick list of your recent submission activities</p>
                </div>
                <button
                  onClick={() => onNavigate("submissions")}
                  className="btn-ghost text-xs px-3 py-1.5 flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  View All
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
              <div className="space-y-3">
                {statsLoading ? (
                  <SkeletonList rows={5} />
                ) : realSubmissions.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">No submissions yet.</p>
                ) : (
                  realSubmissions.slice(0, 5).map((s) => {
                    const logo = s.festivalLogo;
                    return (
                      <div key={s.id} className="flex items-center justify-between py-3 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                        <div className="flex items-center gap-3">
                          {logo ? (
                            <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 border border-slate-100 dark:border-slate-800 bg-white">
                              <img src={logo} alt={s.festival} className="w-full h-full object-cover" />
                            </div>
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-primary/8 dark:bg-primary/15 flex items-center justify-center shrink-0">
                              <svg className="w-4.5 h-4.5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-bold text-slate-800 dark:text-white">{s.festival}</p>
                            <p className="text-[11px] text-slate-400">Submission Fee · {s.submitted}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-extrabold text-slate-700 dark:text-slate-300">-{s.fee}</p>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#1cac78]/10 text-[#1cac78]">{normalizeSelectionStatusLabel(s.status)}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {selectedStat === "Results" && (
            <div className="glass rounded-lg p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Results <span className="font-sans font-normal">&</span> Certificates</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Download your official selection certificates and award laurels</p>
                </div>
                <button
                  onClick={() => onNavigate("results")}
                  className="btn-ghost text-xs px-3 py-1.5 flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  View All
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {statsLoading ? (
                  <>
                    <SkeletonCard />
                    <SkeletonCard />
                    <SkeletonCard />
                    <SkeletonCard />
                  </>
                ) : realResults.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6 col-span-full">No results yet.</p>
                ) : (
                realResults.slice(0, 4).map((r) => {
                  const item = { id: r.id, project: r.project, festival: r.festival, result: normalizeSelectionStatusLabel(r.result), date: r.date, hasCertificate: r.certificate === "Available" && !!r.certificateUrl, certificateUrl: r.certificateUrl };
                  return (
                    <div key={r.id} className="flex items-stretch rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/20 hover:border-primary/25 hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-all shadow-xs duration-300 overflow-hidden group">
                      {/* Info & Actions Area */}
                      <div className="flex flex-col gap-2 p-3 pl-4 flex-1 min-w-0">
                        {/* Row 1: Festival name + Status */}
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-serif text-sm font-extrabold text-slate-800 dark:text-white leading-tight truncate flex-1 min-w-0">
                            {item.festival}
                          </p>
                          <span className={`inline-flex items-center gap-1 shrink-0 px-2 py-0.5 rounded-full text-[10px] font-black leading-none ${getResultStatusColorClass(item.result)} ${getResultStatusBadgeClass(item.result)}`}>
                            {item.result}
                          </span>
                        </div>

                        {/* Row 2: Project · date + buttons */}
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[10px] text-slate-400 truncate">
                            {item.project} · {item.date}
                          </p>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => {
                                setDownloadResult(item);
                                setSelectedFiles(["result-letter"]);
                                setActivePreviewId("result-letter");
                                setDownloadType("result");
                              }}
                              className="px-2.5 py-1 border border-slate-200 dark:border-slate-800 hover:border-primary/40 rounded-md text-[10px] font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900/50 hover:text-accent hover:bg-primary/5 transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                              </svg>
                              Result
                            </button>
                            {item.hasCertificate && (
                              <button
                                onClick={() => {
                                  setDownloadResult(item);
                                  setSelectedFiles(["certificate"]);
                                  setActivePreviewId("certificate");
                                  setDownloadType("certificate");
                                }}
                                className="px-2.5 py-1 bg-primary/15 hover:bg-primary/25 text-accent dark:text-[#38bdf8] border border-primary/20 hover:border-primary/40 rounded-md text-[10px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                                Cert
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }))}
              </div>
            </div>
          )}

          {selectedStat === "Projects" && (
            <div className="glass rounded-lg p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-serif text-lg font-bold text-slate-900 dark:text-white">My Projects</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Manage and review your cinematic creations</p>
                </div>
                <button
                  onClick={() => onNavigate("my-projects")}
                  className="btn-ghost text-xs px-3 py-1.5 flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  View All
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
              <div className="space-y-3">
                {statsLoading ? (
                  <SkeletonList rows={3} />
                ) : realProjects.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">No projects listed yet.</p>
                ) : (
                realProjects.slice(0, 3).map((p) => (
                  <div key={p.id} className="flex items-start justify-between p-3.5 rounded-lg bg-slate-50/50 dark:bg-slate-800/25 border border-slate-100 dark:border-slate-800/80 hover:border-primary/20 transition-all group">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-14 rounded-md overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-sm">
                        <img src={p.posterUrl} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <p className="text-sm font-bold text-slate-800 dark:text-white group-hover:text-accent transition-colors">{p.title}</p>
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${p.status === "Public" ? "bg-[#1cac78]/10 text-[#1cac78] border-[#1cac78]/25" : p.status === "Draft" ? "bg-slate-400/10 text-slate-400 border-slate-400/25" : "bg-primary/10 text-accent border-primary/25"}`}>{p.status}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{p.type} · {p.genre.join(", ")} · {p.year} · {p.runtime} min</p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          {(() => {
                            const statsList = [
                              { value: p.submissions, label: `${p.submissions} Submission${p.submissions !== 1 ? "s" : ""}`, colorClass: "text-slate-700 dark:text-slate-300" },
                              { value: p.selections, label: `${p.selections} Selection${p.selections !== 1 ? "s" : ""}`, colorClass: "text-[#0d9488]" },
                              { value: p.finalists, label: `${p.finalists} Total finalist${p.finalists !== 1 ? "s" : ""}`, colorClass: "text-[#2563eb]" },
                              { value: p.honorableMentions, label: `${p.honorableMentions} Total honorable mention${p.honorableMentions !== 1 ? "s" : ""}`, colorClass: "text-[#db2777]" },
                              { value: p.withdrawn, label: `${p.withdrawn} Total withdrawn`, colorClass: "text-[#475569]" },
                              { value: p.notSelected, label: `${p.notSelected} Total not selected`, colorClass: "text-[#1e3a8a] dark:text-[#60a5fa]" },
                            ].filter(s => s.value > 0);

                            return statsList.map((stat, idx) => (
                              <Fragment key={idx}>
                                {idx > 0 && <span className="w-px h-3 bg-slate-200 dark:bg-slate-700" />}
                                <span className="text-[10px] text-slate-500">
                                  <span className={`font-bold ${stat.colorClass}`}>{stat.value}</span> {stat.label.substring(stat.label.indexOf(" ") + 1)}
                                </span>
                              </Fragment>
                            ));
                          })()}
                        </div>
                      </div>
                    </div>
                    <div className="self-center shrink-0 ml-4">
                      <a
                        href={`/projects/${p.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-primary/50 hover:text-accent hover:bg-primary/5 transition-all shadow-xs"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        View
                      </a>
                    </div>
                  </div>
                )))}
              </div>
            </div>
          )}

          {/* Global Submissions Map */}
          <section className="hub-geography" data-expanded={mapOpen}>
            <div className="hub-map-heading">
              <div><h2>Submission Geography</h2><p>Track and filter your global festival presence</p></div>
              <button className="btn-ghost" aria-expanded={mapOpen} onClick={() => setMapOpen(!mapOpen)}>{mapOpen ? "Close Map" : "View Map"}</button>
            </div>
            {!mapOpen && <GlobeArt />}
            <div hidden={!mapOpen}>
            <style>{`
            .map-country-path {
              fill: #f1f5f9;
              stroke: #cbd5e1;
              stroke-width: 0.5;
              transition: all 0.2s ease;
            }
            .dark .map-country-path {
              fill: #0f172a;
              stroke: #1e293b;
            }
            .map-country-path:hover {
              fill: #e2e8f0;
            }
            .dark .map-country-path:hover {
              fill: #1e293b;
            }

            /* Countries with submissions */
            .map-country-path.has-submissions {
              fill: #93c5fd;
              stroke: #2563eb;
              stroke-width: 0.75;
            }
            .dark .map-country-path.has-submissions {
              fill: #1e3a8a;
              stroke: #3b82f6;
              stroke-width: 0.75;
            }
            .map-country-path.has-submissions:hover {
              fill: #60a5fa;
            }
            .dark .map-country-path.has-submissions:hover {
              fill: #2563eb;
            }

            /* Active / Selected country */
            .map-country-path.selected-country {
              fill: #2563eb !important;
              stroke: #3b82f6 !important;
              stroke-width: 1.25 !important;
            }
            .dark .map-country-path.selected-country {
              fill: #0284c7 !important;
              stroke: #38bdf8 !important;
              stroke-width: 1.25 !important;
            }
          `}</style>

            <div className="mb-6">
              {/* Country Filters */}
              <div className="flex flex-wrap items-center gap-1.5 relative">
                {["All", ...primaryCountries].map((country) => (
                  <button
                    key={country}
                    onClick={() => {
                      setSelectedCountry(country);
                      setIsDropdownOpen(false);
                    }}
                    className={`text-xs px-3 py-1.5 rounded-lg transition-all border ${selectedCountry === country
                      ? "bg-primary/10 text-accent border-primary/30 font-bold shadow-xs"
                      : "bg-slate-50/55 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 border-slate-100 dark:border-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800/80"
                      }`}
                  >
                    {country}
                  </button>
                ))}

                {/* More Dropdown */}
                {dropdownCountries.length > 0 && (
                  <div className="relative">
                    <button
                      onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      className={`text-xs px-3 py-1.5 rounded-lg transition-all border flex items-center gap-1.5 ${isDropdownActive
                        ? "bg-primary/10 text-accent border-primary/30 font-bold shadow-xs"
                        : "bg-slate-50/55 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 border-slate-100 dark:border-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800/80"
                        }`}
                    >
                      <span>
                        {isDropdownActive ? selectedCountry : "More"}
                      </span>
                      <svg className={`w-3 h-3 transition-transform duration-200 ${isDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {isDropdownOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-30"
                          onClick={() => setIsDropdownOpen(false)}
                        />
                        <div className="absolute right-0 mt-1.5 w-36 rounded-lg bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-lg p-1 z-40">
                          {dropdownCountries.map((country) => (
                            <button
                              key={country}
                              onClick={() => {
                                setSelectedCountry(country);
                                setIsDropdownOpen(false);
                              }}
                              className={`w-full text-left text-xs px-3 py-2 rounded-md transition-colors ${selectedCountry === country
                                ? "bg-primary/10 text-accent font-bold"
                                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white"
                                }`}
                            >
                              {country}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* SVG Map (8 Cols) */}
              <div className="lg:col-span-8 bg-slate-50/20 dark:bg-slate-900/10 rounded-xl p-4 border border-slate-100 dark:border-slate-800/40 relative overflow-hidden flex flex-col items-center justify-center min-h-[300px]">
                {/* Map background grids */}
                <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />

                {mapSvg ? (
                  <div
                    ref={mapRef}
                    onClick={handleMapClick}
                    onMouseOver={handleMapMouseOver}
                    onMouseOut={handleMapMouseOut}
                    className="w-full h-auto max-w-2xl z-10 select-none submissions-map"
                    dangerouslySetInnerHTML={{ __html: mapSvg }}
                  />
                ) : (
                  <div className="animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800 w-full max-w-2xl h-64" />
                )}

                {/* Floating Map Legend */}
                <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800/80 text-[10px] text-slate-500 dark:text-slate-400 shadow-sm z-20">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded bg-blue-500/30 dark:bg-blue-900/50 border border-blue-500 inline-block" />
                      <span>Submitted Countries</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded bg-primary inline-block" />
                      <span>Selected Country</span>
                    </div>
                  </div>
                  {hoveredCountry && (
                    <span className="font-bold text-accent dark:text-[#38bdf8] truncate max-w-[200px]">
                      {hoveredCountry}
                    </span>
                  )}
                </div>
              </div>

              {/* Submissions in Selected Country (4 Cols) */}
              <div className="lg:col-span-4 h-full flex flex-col justify-start self-stretch">
                <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] pr-1 scrollbar-thin">
                  {filteredSubmissions.length > 0 ? (
                    filteredSubmissions.map((sub, i) => {
                      const logo = sub.festivalLogo;
                      return (
                        <div
                          key={i}
                          className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/10 hover:border-emerald-500/20 transition-all flex items-start gap-2.5 group"
                        >
                          {logo ? (
                            <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 border border-slate-100 dark:border-slate-800 bg-white">
                              <img src={logo} alt={sub.festival} className="w-full h-full object-cover" />
                            </div>
                          ) : (
                            <span className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-100 dark:border-slate-800 shrink-0 text-slate-500 dark:text-slate-400">
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                              </svg>
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-slate-800 dark:text-white truncate group-hover:text-accent dark:group-hover:text-[#38bdf8] transition-colors">
                                {sub.festival}
                              </p>
                            </div>
                            <p className="text-[10px] text-slate-400 mt-0.5">{sub.city}, {sub.country}</p>

                            <div className="flex items-center justify-between mt-2 pt-1 border-t border-dashed border-slate-100 dark:border-slate-800/50">
                              <span className="text-[9px] font-semibold text-slate-400">{sub.date}</span>
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${["Not Selected", "Disqualified", "Withdrawn"].includes(sub.status)
                                ? "bg-[#e22635]/10 text-[#e22635]"
                                : (QUALIFYING_SELECTION_STATUSES as readonly string[]).includes(sub.status)
                                  ? "bg-emerald-500/10 text-emerald-500"
                                  : sub.status === "Under Review"
                                    ? "bg-amber-500/10 text-amber-500"
                                    : "bg-blue-500/10 text-blue-500"
                                }`}>
                                {normalizeSelectionStatusLabel(sub.status)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                      <p className="text-xs text-slate-400 font-bold">No submissions found</p>
                      <p className="text-[10px] text-slate-500 mt-1">Try selecting another country filter.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            </div>
          </section>

          {/* Promotional Carousel */}
          {promoFestivals.length > 0 && (
            <div className="relative rounded-lg overflow-hidden h-[180px] md:h-[200px] shadow-lg group">
              <AnimatePresence mode="wait">
                <motion.div
                  key={promoFestivals[promoIdx].id}
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                  className={`absolute inset-0 p-6 sm:p-8 flex flex-col justify-between text-white bg-cover bg-center ${promoFestivals[promoIdx].image ? "" : `bg-gradient-to-r ${PROMO_GRADIENTS[promoIdx % PROMO_GRADIENTS.length]}`}`}
                  style={promoFestivals[promoIdx].image ? { backgroundImage: `url(${promoFestivals[promoIdx].image})` } : undefined}
                >
                  {promoFestivals[promoIdx].image && <div className="absolute inset-0 bg-black/45" />}

                  <div className="space-y-2 relative z-10 max-w-lg">
                    <span className="inline-block bg-white/20 text-white text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider backdrop-blur-sm">
                      {promoFestivals[promoIdx].badgeText}
                    </span>
                    <h2 className="font-serif text-xl sm:text-2xl font-bold leading-tight">
                      {promoFestivals[promoIdx].title}
                    </h2>
                    {promoFestivals[promoIdx].subtitle && (
                      <p className="text-xs sm:text-sm text-white/90">
                        {promoFestivals[promoIdx].subtitle}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 relative z-10 border-t border-white/20">
                    <div className="text-[11px] font-medium text-white/80">
                      {promoFestivals[promoIdx].metaText && <span>{promoFestivals[promoIdx].metaText}</span>}
                      {promoFestivals[promoIdx].metaText && promoFestivals[promoIdx].metaHighlight && (
                        <span className="mx-2 hidden sm:inline">·</span>
                      )}
                      {promoFestivals[promoIdx].metaHighlight && (
                        <span className="block sm:inline text-amber-300 font-bold">{promoFestivals[promoIdx].metaHighlight}</span>
                      )}
                    </div>
                    {promoFestivals[promoIdx].ctaText && (
                      <a
                        href={promoFestivals[promoIdx].url}
                        {...(promoFestivals[promoIdx].external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="self-start sm:self-center bg-white text-slate-900 hover:bg-slate-100 transition-all font-bold text-xs px-4 py-2 rounded-lg shadow-md hover:scale-105 active:scale-95 shrink-0"
                      >
                        {promoFestivals[promoIdx].ctaText}
                      </a>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Carousel indicators */}
              <div className="absolute bottom-4 left-6 flex gap-1.5 z-20">
                {promoFestivals.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setPromoIdx(i)}
                    className={`w-2 h-2 rounded-full transition-all ${promoIdx === i ? "bg-white w-5" : "bg-white/40"}`}
                  />
                ))}
              </div>

              {/* Navigation Arrows */}
              <button
                onClick={() => setPromoIdx(prev => (prev - 1 + promoFestivals.length) % promoFestivals.length)}
                className="absolute right-12 top-4 w-7 h-7 bg-black/20 hover:bg-black/40 text-white rounded-full flex items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity z-20"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7" /></svg>
              </button>
              <button
                onClick={() => setPromoIdx(prev => (prev + 1) % promoFestivals.length)}
                className="absolute right-4 top-4 w-7 h-7 bg-black/20 hover:bg-black/40 text-white rounded-full flex items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity z-20"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
          )}

          {/* Festival Recommendations — Pro/Premium perk only */}
          {isProOrPremium && (
          <div className="glass rounded-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Personalized Recommendations</h2>
                <p className="text-xs text-slate-400 mt-0.5">Based on your projects and submission history</p>
              </div>
              <Link href="/festivals" className="btn-ghost text-xs px-3 py-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                Browse All
              </Link>
            </div>
            <div className="space-y-4">
              {recommendedLoading ? (
                <SkeletonList rows={3} />
              ) : recommended.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center p-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  <p className="text-xs text-slate-400 font-bold">No matching festivals right now</p>
                  <p className="text-[10px] text-slate-500 mt-1">Add a project or check back once more festivals open submissions.</p>
                </div>
              ) : recommended.map((r) => (
                <div key={r.id} className="flex flex-col md:flex-row items-center gap-5 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/20 hover:border-primary/25 hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-all shadow-xs hover:shadow-md duration-300 relative overflow-hidden group">

                  {/* Top Right: Pro / Premium Badge */}
                  {r.membership && (
                    <MembershipBadge membership={r.membership} size="sm" className="absolute top-3.5 right-3.5 z-10" />
                  )}

                  {/* Left side: Thumbnail image */}
                  <div className="w-full md:w-36 h-24 rounded-lg overflow-hidden shrink-0 relative bg-slate-200 dark:bg-slate-800 shadow-sm flex items-center justify-center">
                    {r.image ? (
                      <img
                        src={r.image}
                        alt={r.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0H5m14 0h2M5 21H3M9 7h1m-1 4h1m4-4h1m-1 4h1M9 21v-4a1 1 0 011-1h4a1 1 0 011 1v4" />
                      </svg>
                    )}
                  </div>

                  {/* Center: Details and match meter */}
                  <div className="flex-1 min-w-0 w-full pr-14 md:pr-0">
                    <h3 className="font-serif text-base font-extrabold text-slate-800 dark:text-white group-hover:text-accent transition-colors leading-tight mb-1 truncate">
                      {r.name}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap">
                      Event: {r.eventDate} <span className="mx-1.5 text-slate-300 dark:text-slate-700">·</span> Deadline: {r.deadline}
                    </p>

                    {/* Match score, based on this festival's genre/category/project-type overlap with your own projects */}
                    <div className="mt-3 flex items-center gap-3">
                      <div className="w-28 h-1.5 bg-slate-200 dark:bg-slate-800/80 rounded-full overflow-hidden shrink-0">
                        <div
                          className="h-full bg-gradient-to-r from-primary to-[#1cac78] rounded-full transition-all duration-500"
                          style={{ width: `${r.matchVal}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-[#1cac78] uppercase tracking-wider">
                        {r.matchVal}% Match
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2 mt-3 md:mt-0 w-full md:w-auto justify-end z-10 md:self-end">
                    <Link
                      href={r.hasTickets ? "/festivals/checkout?slug=" + encodeURIComponent(r.slug) : "/festivals/" + r.slug}
                      className="px-3.5 py-1.5 border border-slate-200 dark:border-slate-800 hover:border-primary/40 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900/50 hover:text-accent hover:bg-primary/5 transition-all shadow-xs"
                    >
                      {r.hasTickets ? "Buy Tickets" : "View Festival"}
                    </Link>
                    <Link
                      href={`/festivals/${r.slug}?submit=true`}
                      className="px-3.5 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-[11px] font-bold transition-all shadow-xs hover:shadow-primary/15"
                    >
                      Submit Now
                    </Link>
                  </div>

                </div>
              ))}
            </div>
          </div>
          )}
        </div>

        {/* Right Column - Sponsored Banners & Partner Logos */}
        <div className="hub-secondary">
          <div className="hub-service">
            <button onClick={() => onNavigate(showMarketing ? "marketing" : "design-services")} className="hub-design">
              <span>{showMarketing ? "Featured Service" : "New Service"}</span>
              <h3>{showMarketing ? "Promote Your Project" : "Create Your Design"}</h3>
              <p>{showMarketing ? "Show your film to festival programmers and industry professionals." : "Brand kits, logos, posters & festival websites crafted by our design team."}</p>
              <b>{showMarketing ? "Launch Campaign" : "Explore Design Services"} <span aria-hidden="true">&rarr;</span></b>
            </button>
            <button className="hub-switch" aria-label={showMarketing ? "Show design services" : "Show project promotion"} onClick={() => setShowMarketing(!showMarketing)}>
              <i className={showMarketing ? "" : "current"} /><i className={showMarketing ? "current" : ""} />
            </button>
          </div>
          {/* My Tickets Overview */}
          <div className="hub-tickets">
            {/* Header */}
            <div className="bg-slate-100/75 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800/50 px-4 py-2.5 flex items-center justify-between">
              <span className="text-[10px] font-black text-slate-700 dark:text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-accent" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6a3 3 0 00-3-3H6.75A3.75 3.75 0 003 6.75v10.5A3.75 3.75 0 006.75 21h6.75a3 3 0 00-3-3V6z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6h1.5a3 3 0 013 3v6a3 3 0 01-3 3h-1.5" />
                </svg>
                My Tickets Overview
              </span>
              <button
                onClick={() => onNavigate("tickets")}
                className="text-[9px] font-black text-accent hover:underline uppercase tracking-wider cursor-pointer"
              >
                View All
              </button>
            </div>
            {/* Body */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800/60 px-4">
              {(() => {
                const activeTickets = tickets.filter((t) => t.status === "Active").slice(0, 3);
                if (statsLoading || !activeTickets.length) {
                  return <div className="hub-ticket-state"><i aria-hidden="true" />{statsLoading ? "Loading..." : "No active tickets"}</div>;
                }
                return activeTickets.map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-3 group/item">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-850 dark:text-slate-100 group-hover/item:text-accent transition-colors truncate leading-tight">{t.event}</p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">{t.type} · {t.date}</p>
                    </div>
                    <div className="text-right shrink-0 ml-3 flex flex-col items-end justify-center">
                      <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 block">{t.price}</span>
                      <span className="inline-block text-[8px] font-black px-1.5 py-0.5 rounded-full bg-[#1cac78]/10 text-[#1cac78] uppercase tracking-wider leading-none mt-1">
                        {t.status}
                      </span>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>

          {/* Sticky Note */}
          {canUsePersonalTools && (
          <div className="hub-note">
            <label htmlFor="hub-note" className="bg-slate-100/75 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800/50 px-4 py-2.5 flex items-center justify-between">
              <span className="text-[10px] font-black text-slate-700 dark:text-slate-200 uppercase tracking-widest">Sticky Note</span>
              <svg className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M16.828 2.086a2 2 0 012.828 0l2.286 2.286a2 2 0 010 2.828l-1.414 1.414-5.1-5.1 1.414-1.414zM13.9 5.1L3 16v5h5L18.9 10.1l-5-5z" />
              </svg>
            </label>
            {/* Body */}
            <div className="bg-slate-50/40 dark:bg-slate-950/60">
              <textarea
                id="hub-note"
                aria-label="Sticky note"
                value={stickyNote}
                onChange={(e) => handleStickyNoteChange(e.target.value)}
                placeholder="Type your notes, ideas, or to-do list here..."
                className="w-full h-36 p-4 bg-transparent text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none resize-y border-none"
              />
            </div>
          </div>
          )}
          {/* Featured Festivals — the whole section (header + grid) only
              renders once there's actually something to feature, instead of
              taking up sidebar space with an empty-state message. */}
          {featuredFestivals.length > 0 && (
            <>
              <div className="flex items-center justify-between px-1 pt-1">
                <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Feature Festival</span>
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700"></span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {featuredFestivals.map((fest) => (
                  <a
                    key={fest.id}
                    href={fest.hasTickets ? "/festivals/checkout?slug=" + encodeURIComponent(fest.slug) : "/festivals/" + fest.slug}
                    className="group relative aspect-square bg-white dark:bg-slate-900 rounded-lg overflow-hidden border border-slate-100 dark:border-slate-800/80 cursor-pointer block hover:border-primary/30 hover:scale-102 transition-all shadow-sm"
                  >
                    {fest.logo ? (
                      <img
                        src={fest.logo}
                        alt={fest.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-slate-100 dark:bg-slate-800" />
                    )}
                    <div className="absolute inset-0 bg-black/80 dark:bg-black/85 opacity-0 group-focus-visible:opacity-100 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center p-2">
                      <span className="text-white font-bold text-[9px] uppercase tracking-wider text-center border border-white/50 hover:border-white hover:bg-white/10 transition-colors px-2 py-1.5 rounded">
                        {fest.hasTickets ? "Buy Tickets" : "View Festival"}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </>
          )}

        </div>
      </div>

      {/* Download Dialog Modal */}
      {downloadResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-3xl bg-white dark:bg-[#0a0a0a] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">
                  {downloadType === "result" ? "Download Result" : "Download Certificate"}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{downloadResult.festival} · {downloadResult.project}</p>
              </div>
              <button
                onClick={() => setDownloadResult(null)}
                disabled={isDownloading}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left Column: Selection & Format */}
              <div className="space-y-5">
                {/* Asset Selection */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">Select Assets</label>
                    <button
                      type="button"
                      onClick={() => {
                        const modalFiles = getModalFiles(downloadResult);
                        if (selectedFiles.length === modalFiles.length) {
                          setSelectedFiles([]);
                        } else {
                          setSelectedFiles(modalFiles.map(f => f.id));
                        }
                      }}
                      className="text-[10px] font-bold text-accent hover:underline cursor-pointer"
                    >
                      {selectedFiles.length === getModalFiles(downloadResult).length ? "Deselect All" : "Select All"}
                    </button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {getModalFiles(downloadResult).map((file) => {
                      const isChecked = selectedFiles.includes(file.id);
                      const isActive = activePreviewId === file.id;
                      return (
                        <div
                          key={file.id}
                          onMouseEnter={() => setActivePreviewId(file.id)}
                          onClick={() => {
                            setActivePreviewId(file.id);
                            if (isChecked) {
                              setSelectedFiles(selectedFiles.filter(id => id !== file.id));
                            } else {
                              setSelectedFiles([...selectedFiles, file.id]);
                            }
                          }}
                          className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${isActive
                            ? "border-primary bg-primary/5 dark:bg-primary/10"
                            : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                            }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              readOnly
                              className="rounded border-slate-300 dark:border-slate-700 text-accent focus:ring-primary pointer-events-none"
                            />
                            <div className="min-w-0">
                              <p className={`text-xs font-bold truncate ${isActive ? "text-accent" : "text-slate-800 dark:text-white"}`}>{file.name}</p>
                              <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">{file.type}</p>
                            </div>
                          </div>

                          {/* Tiny thumbnail */}
                          <div className="w-8 h-8 rounded bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                            {file.id === "certificate" && downloadResult.certificateUrl ? (
                              <img src={downloadResult.certificateUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: Full Preview Panel */}
              <div className="flex flex-col h-full justify-between bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-200/60 dark:border-slate-800/80 p-4 min-h-[300px]">
                <div className="text-center pb-2 border-b border-slate-100 dark:border-slate-800/60">
                  <span className="text-[10px] font-black text-accent uppercase tracking-wider">Asset Preview</span>
                </div>
                <div className="flex-1 flex items-center justify-center py-4">
                  {activePreviewId === "certificate" && downloadResult.certificateUrl ? (
                    <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden shadow-md border border-slate-200 dark:border-slate-800 bg-black flex items-center justify-center animate-fadeIn">
                      <img
                        src={downloadResult.certificateUrl}
                        alt="Certificate preview"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : activePreviewId === "result-letter" ? (
                    <div className="w-full aspect-[4/3] rounded-lg border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center gap-2 animate-fadeIn">
                      <svg className="w-10 h-10 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="text-[10px] text-slate-400">Generated as a PDF on download</p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">Select an asset to view preview</p>
                  )}
                </div>
                <div className="text-center pt-2">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">
                    {activePreviewId === "result-letter" ? `Result Letter (${downloadResult.result})` : "Official Certificate"}
                  </p>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">
                    {activePreviewId ? `${activePreviewId === "result-letter" ? "pdf" : "image"} asset` : ""}
                  </p>
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/60">
              <button
                type="button"
                onClick={() => setDownloadResult(null)}
                disabled={isDownloading}
                className="btn-ghost text-xs px-4 py-2"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={isDownloading || selectedFiles.length === 0}
                className="btn-red text-xs px-5 py-2 flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isDownloading ? (
                  <>
                    <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Downloading...
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Download ({selectedFiles.length})
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
