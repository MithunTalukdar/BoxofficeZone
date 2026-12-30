"use client";

import { FolderOpen } from "lucide-react";
import PanelHeading from "@/components/dashboard/PanelHeading";
import { sharedGet } from "@/lib/sharedGet";
import { useState, useEffect, Fragment } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { type SocialLink } from "@/lib/data";
import { useProjectTaxonomy } from "@/lib/useProjectTaxonomy";
import { NavSection, MediaItem, NewsItem } from "./types";
import GalleryMediaSection from "./GalleryMediaSection";
import MultiSelectField from "./MultiSelectField";
import { SkeletonList } from "./Skeleton";
import { IMAGE_SPECS, checkImageFile, filterImageFiles } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";
import { uploadMediaFile } from "@/lib/uploadVideo";
import { projectImageId } from "@/lib/project-media-link";
import { isBunnyUrl } from "@/lib/bunny-shared";
import { pollVideoProcessing } from "@/lib/pollVideoProcessing";
import VideoUploadField from "./VideoUploadField";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function MyProjectsPanel({ onNavigate }: { onNavigate: (section: NavSection) => void }) {
  type Credit = { role: string; name: string };
  type Award = {
    festival: string;
    year: string;
    category: string;
    type: string;
    country?: string;
    place?: string;
    date?: string;
  };
  type Project = {
    id: string;
    title: string;
    type: string;
    genre: string[];
    runtime: string;
    country: string;
    year: string;
    synopsis: string;
    titleOriginal?: string;
    hasOriginalTitle?: boolean;
    showOriginalTitle?: boolean;
    synopsisOriginal?: string;
    hasOriginalSynopsis?: boolean;
    showOriginalSynopsis?: boolean;
    directorStatement: string;
    language: string;
    // Category
    category: string[];
    // Roles this project appears under on the public profile (e.g.
    // "Director") — see CreateProjectPanel.tsx's picker.
    profileRoles: string[];
    // Credits
    credits: Credit[];
    // Specifications
    aspectRatio: string;
    frameRate: string;
    soundFormat: string;
    subtitles: string;
    colorFormat: string;
    // Awards
    awards: Award[];
    // Links & Media
    screenerUrl: string;
    trailerUrl: string;
    // Populated straight from the /api/v1/creator/video-upload response
    // right after a successful video upload — used only to report the size
    // back on save (see saveEdit); never displayed directly.
    mainFileSizeMB?: number;
    trailerSizeMB?: number;
    websiteUrl: string;
    // Privacy & Password
    filePrivacy?: "public" | "private" | "festival" | "password";
    filePassword?: string;
    city?: string;
    projectSlug?: string;
    downloadPermission?: "request" | "allow";
    // Status
    status: "Public" | "Draft" | "Private";
    visibility: "Public" | "Private";
    submissions: number;
    selections: number;
    finalists: number;
    honorableMentions: number;
    withdrawn: number;
    notSelected: number;
    posterUrl: string;
    bannerImage?: string;
    additionalImages: string[];
    socialLinks?: SocialLink[];
    attachments?: MediaItem[];
    news?: NewsItem[];
    specs?: { key: string; value: string }[];
    // Set while this project has an active (non-withdrawn, non-disqualified)
    // submission to a festival that hasn't ended yet — title, synopsis,
    // poster/banner images, and files are locked until it does.
    locked?: boolean;
    lockedUntil?: string | null;
    lockedFestivalNames?: string[];
  };

  const defaultCredits: Credit[] = [
    { role: "Director", name: "" },
    { role: "Producer", name: "" },
    { role: "Writer", name: "" },
    { role: "Lead Actor / Actress", name: "" },
  ];

  const defaultAward: Award = { festival: "", year: "", category: "", type: "Winner", country: "", place: "", date: "" };

  const mapApiProject = (p: Project & { slug?: string }): Project => ({
    id: p.id,
    title: p.title ?? "",
    type: p.type ?? "",
    genre: p.genre ?? [],
    runtime: p.runtime ?? "",
    country: p.country ?? "",
    year: p.year ?? "",
    synopsis: p.synopsis ?? "",
    titleOriginal: p.titleOriginal ?? "",
    hasOriginalTitle: p.hasOriginalTitle ?? false,
    showOriginalTitle: p.showOriginalTitle ?? true,
    synopsisOriginal: p.synopsisOriginal ?? "",
    hasOriginalSynopsis: p.hasOriginalSynopsis ?? false,
    showOriginalSynopsis: p.showOriginalSynopsis ?? true,
    directorStatement: "",
    language: p.language ?? "",
    city: p.city ?? "",
    category: p.category ?? [],
    profileRoles: p.profileRoles ?? [],
    credits: (p.credits ?? []).length > 0 ? p.credits : defaultCredits.map(c => ({ ...c })),
    aspectRatio: "",
    frameRate: "",
    soundFormat: "",
    subtitles: "",
    colorFormat: "",
    awards: p.awards ?? [],
    screenerUrl: p.screenerUrl ?? "",
    trailerUrl: p.trailerUrl ?? "",
    websiteUrl: p.websiteUrl ?? "",
    filePrivacy: p.filePrivacy ?? "public",
    filePassword: "",
    projectSlug: p.projectSlug ?? p.slug ?? "",
    downloadPermission: p.downloadPermission ?? "request",
    status: p.status ?? "Draft",
    visibility: p.visibility ?? "Private",
    submissions: p.submissions ?? 0,
    selections: p.selections ?? 0,
    finalists: p.finalists ?? 0,
    honorableMentions: p.honorableMentions ?? 0,
    withdrawn: p.withdrawn ?? 0,
    notSelected: p.notSelected ?? 0,
    posterUrl: p.posterUrl ?? "",
    bannerImage: p.bannerImage ?? "",
    additionalImages: p.additionalImages ?? [],
    socialLinks: p.socialLinks ?? [],
    attachments: p.attachments ?? [],
    news: p.news ?? [],
    specs: p.specs ?? [],
    locked: p.locked ?? false,
    lockedUntil: p.lockedUntil ?? null,
    lockedFestivalNames: p.lockedFestivalNames ?? [],
  });

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isVerified, setIsVerified] = useState(true);
  const [canUsePasswordProtection, setCanUsePasswordProtection] = useState(false);

  const loadProjects = () => {
    setLoading(true);
    setLoadError("");
    sharedGet("/api/v1/projects/me")
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't load your projects.");
        setProjects((json?.data ?? []).map(mapApiProject));
      })
      .catch((err) => {
        setProjects([]);
        setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load your projects. Please try again.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(loadProjects, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sharedGet("/api/v1/creator/profile")
      .then(res => res.json())
      .then(json => setIsVerified(!!json?.data?.isVerified))
      .catch(() => {});
    sharedGet("/api/v1/creator/membership")
      .then(res => res.json())
      .then(json => setCanUsePasswordProtection(json?.data?.membership === "Pro" || json?.data?.membership === "Premium"))
      .catch(() => {});
  }, []);

  type StorageQuota = { tier: string; totalGB: number | null; usedMB: number; remainingMB: number | null; unlimited: boolean };
  const [storageQuota, setStorageQuota] = useState<StorageQuota | null>(null);
  const loadStorageQuota = () => {
    sharedGet("/api/v1/creator/storage")
      .then(res => res.json())
      .then(json => setStorageQuota(json?.data ?? null))
      .catch(() => {});
  };
  useEffect(() => { loadStorageQuota(); }, []);

  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const projectTaxonomy = useProjectTaxonomy(!!editingProject);
  const isProjectLocked = !!editingProject?.locked;
  const lockedFieldNote = editingProject?.locked
    ? `Locked while submitted to ${(editingProject.lockedFestivalNames ?? []).join(", ") || "a festival"} — can't be changed until the festival ends${
        editingProject.lockedUntil ? ` (${new Date(editingProject.lockedUntil).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })})` : ""
      }.`
    : "";
  const [slugChangedOnce, setSlugChangedOnce] = useState(false);
  const [pendingSlugRequest, setPendingSlugRequest] = useState<string | null>(null);
  const [tempProjectSlug, setTempProjectSlug] = useState("");
  const [projectSlugCheck, setProjectSlugCheck] = useState<{ checking: boolean; checkedValue: string; available: boolean; suggestions: string[] } | null>(null);
  const [urlChangeBusy, setUrlChangeBusy] = useState(false);
  const [urlChangeError, setUrlChangeError] = useState("");
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Project>>({});
  const [posterUploadError, setPosterUploadError] = useState("");
  const [coverPhotoUploadError, setCoverPhotoUploadError] = useState("");
  const [trailerUploading, setTrailerUploading] = useState(false);
  const [trailerUploadProgress, setTrailerUploadProgress] = useState(0);
  const [trailerUploadError, setTrailerUploadError] = useState("");
  const [trailerProcessing, setTrailerProcessing] = useState(false);
  const [mainVideoUploading, setMainVideoUploading] = useState(false);
  const [mainVideoUploadProgress, setMainVideoUploadProgress] = useState(0);
  const [mainVideoUploadError, setMainVideoUploadError] = useState("");
  const [mainVideoProcessing, setMainVideoProcessing] = useState(false);
  const [editTab, setEditTab] = useState(0);
  const [editCategoryOther, setEditCategoryOther] = useState("");
  const [editGenreOther, setEditGenreOther] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterYear, setFilterYear] = useState<string>("All");
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editAttachmentLinkInput, setEditAttachmentLinkInput] = useState('');
  const [draggedEditAttachmentIndex, setDraggedEditAttachmentIndex] = useState<number | null>(null);
  const [editAttachmentSectionLabel, setEditAttachmentSectionLabel] = useState("Files & Attachments");

  // ── Edit News states & handlers ──
  const [draggedEditNewsIndex, setDraggedEditNewsIndex] = useState<number | null>(null);

  const addEditNewsItem = () => {
    setEditForm(f => ({
      ...f,
      news: [...(f.news ?? []), { id: Date.now(), newsName: '', publisherName: '', thumbnailUrl: '', newsUrl: '' }]
    }));
  };

  const removeEditNewsItem = (id: number) => {
    setEditForm(f => ({
      ...f,
      news: (f.news ?? []).filter(a => a.id !== id)
    }));
  };

  const updateEditNewsItem = (id: number, key: keyof NewsItem, val: string) => {
    setEditForm(f => ({
      ...f,
      news: (f.news ?? []).map(a => a.id === id ? { ...a, [key]: val } : a)
    }));
  };

  const handleEditNewsDrop = (targetIndex: number) => {
    if (draggedEditNewsIndex === null || draggedEditNewsIndex === targetIndex) return;
    const updated = [...(editForm.news ?? [])];
    const [moved] = updated.splice(draggedEditNewsIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setEditForm(f => ({ ...f, news: updated }));
    setDraggedEditNewsIndex(null);
  };

  // ── Edit Specifications states & handlers ──
  const [draggedEditSpecIndex, setDraggedEditSpecIndex] = useState<number | null>(null);
  const [isEditSpecDragEnabled, setIsEditSpecDragEnabled] = useState(false);

  const addEditSpecItem = () => {
    setEditForm(f => ({
      ...f,
      specs: [...(f.specs ?? []), { key: '', value: '' }]
    }));
  };

  const removeEditSpecItem = (idx: number) => {
    setEditForm(f => ({
      ...f,
      specs: (f.specs ?? []).filter((_, i) => i !== idx)
    }));
  };

  const updateEditSpecItem = (idx: number, key: 'key' | 'value', val: string) => {
    setEditForm(f => {
      const updated = [...(f.specs ?? [])];
      if (updated[idx]) {
        updated[idx] = { ...updated[idx], [key]: val };
      }
      return { ...f, specs: updated };
    });
  };

  const handleEditSpecDrop = (targetIndex: number) => {
    if (draggedEditSpecIndex === null || draggedEditSpecIndex === targetIndex) return;
    const updated = [...(editForm.specs ?? [])];
    const [moved] = updated.splice(draggedEditSpecIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setEditForm(f => ({ ...f, specs: updated }));
    setDraggedEditSpecIndex(null);
  };

  const [draggedCreditIndex, setDraggedCreditIndex] = useState<number | null>(null);
  const [isCreditDragEnabled, setIsCreditDragEnabled] = useState(false);

  const handleCreditDrop = (targetIndex: number) => {
    if (draggedCreditIndex === null || draggedCreditIndex === targetIndex) return;
    const updated = [...(editForm.credits ?? [])];
    const [draggedItem] = updated.splice(draggedCreditIndex, 1);
    updated.splice(targetIndex, 0, draggedItem);
    setEditForm(f => ({ ...f, credits: updated }));
    setDraggedCreditIndex(null);
  };

  const [draggedAwardIndex, setDraggedAwardIndex] = useState<number | null>(null);
  const [isAwardDragEnabled, setIsAwardDragEnabled] = useState(false);

  const handleAwardDrop = (targetIndex: number) => {
    if (draggedAwardIndex === null || draggedAwardIndex === targetIndex) return;
    const updated = [...(editForm.awards ?? [])];
    const [draggedItem] = updated.splice(draggedAwardIndex, 1);
    updated.splice(targetIndex, 0, draggedItem);
    setEditForm(f => ({ ...f, awards: updated }));
    setDraggedAwardIndex(null);
  };

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [isLimitDropdownOpen, setIsLimitDropdownOpen] = useState(false);

  const editTabs = [
    { label: "Project Info", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg> },
    { label: "Credits", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg> },
    { label: "Specs", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg> },
    { label: "Awards", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg> },
    { label: "News", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" /></svg> },
    { label: "Media Upload", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg> },
    { label: "Publish", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg> },
  ];

  const statusColors: Record<string, string> = {
    "Public": "bg-[#1cac78]/10 text-[#1cac78] border-[#1cac78]/25",
    "Draft": "bg-slate-400/10 text-slate-400 border-slate-400/25",
    "Private": "bg-primary/10 text-accent border-primary/25",
  };

  const openEdit = (p: Project) => {
    setEditingProject(p);
    setSlugChangedOnce(false);
    setPendingSlugRequest(null);
    setTempProjectSlug(p.projectSlug || "");
    setProjectSlugCheck(null);
    setUrlChangeError("");
    fetch(`/api/v1/projects/${p.id}/url-change-request`)
      .then((r) => r.json())
      .then((json) => {
        if (!json?.data) return;
        setSlugChangedOnce(!!json.data.changedOnce);
        setTempProjectSlug(json.data.currentValue);
        setPendingSlugRequest(json.data.pending?.requestedValue ?? null);
        setEditForm((f) => ({ ...f, projectSlug: json.data.currentValue }));
      })
      .catch(() => {});
    setShowEditPassword(false);
    setEditForm({
      ...p,
      credits: p.credits.map(c => ({ ...c })),
      awards: p.awards.map(a => ({ ...a })),
      additionalImages: [...p.additionalImages],
      socialLinks: p.socialLinks ? p.socialLinks.map(s => ({ ...s })) : [],
      attachments: p.attachments ? p.attachments.map(a => ({ ...a })) : [],
      news: p.news ? p.news.map(art => ({ ...art })) : [],
      filePrivacy: p.filePrivacy || "public",
      filePassword: "",
      projectSlug: p.projectSlug || p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      downloadPermission: p.downloadPermission || "request",
      specs: p.specs ? p.specs.map(s => ({ ...s })) : [
        { key: "Aspect Ratio", value: p.aspectRatio || "" },
        { key: "Frame Rate", value: p.frameRate || "" },
        { key: "Sound Format", value: p.soundFormat || "" },
        { key: "Language", value: p.language || "" },
        { key: "Subtitles Available", value: p.subtitles || "" },
        { key: "Color / B&W", value: p.colorFormat || "" },
      ]
    });
    setEditTab(0);
  };

  const [savingEdit, setSavingEdit] = useState(false);
  const [saveEditError, setSaveEditError] = useState<string | null>(null);

  const saveEdit = async () => {
    if (!editingProject) return;
    const merged = { ...editingProject, ...editForm } as Project;
    setSavingEdit(true);
    setSaveEditError(null);
    try {
      const res = await fetch(`/api/v1/projects/${editingProject.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: merged.title,
          projectType: merged.type,
          completionYear: merged.year,
          categories: merged.category,
          profileRoles: merged.profileRoles ?? [],
          genres: merged.genre,
          runtime: merged.runtime,
          country: merged.country,
          language: merged.language,
          city: merged.city,
          synopsis: merged.synopsis,
          titleOriginal: merged.hasOriginalTitle ? merged.titleOriginal : "",
          hasOriginalTitle: merged.hasOriginalTitle ?? false,
          showOriginalTitle: merged.showOriginalTitle ?? true,
          synopsisOriginal: merged.hasOriginalSynopsis ? merged.synopsisOriginal : "",
          hasOriginalSynopsis: merged.hasOriginalSynopsis ?? false,
          showOriginalSynopsis: merged.showOriginalSynopsis ?? true,
          projectWebsite: merged.websiteUrl,
          posterUrl: merged.posterUrl,
          coverPhotoUrl: merged.bannerImage,
          trailerUrl: merged.trailerUrl,
          mainProjectUrl: merged.screenerUrl,
          trailerSizeMB: merged.trailerSizeMB,
          mainFileSizeMB: merged.mainFileSizeMB,
          socialLinks: (merged.socialLinks ?? []).filter(s => s.url.trim()),
          credits: merged.credits.filter(c => c.name.trim()),
          specs: (merged.specs ?? []).filter(s => s.value.trim()).map(s => ({ key: s.key, value: s.value })),
          awards: merged.awards.filter(a => a.festival.trim()),
          news: (merged.news ?? []).filter(a => a.newsName.trim()).map(({ id, ...rest }) => rest),
          galleryItems: (merged.additionalImages ?? []).filter(url => url.trim()).map(url => ({ type: "link" as const, url })),
          attachmentItems: (merged.attachments ?? []).filter(a => a.url.trim()).map(({ id, ...rest }) => rest),
          visibility: merged.status === "Public" ? "public" : merged.status === "Draft" ? "draft" : "private",
          filePrivacy: merged.filePrivacy ?? "public",
          filePassword: merged.filePassword,
          downloadPermission: merged.downloadPermission ?? "request",
        }),
      });
      if (res.ok) {
        setProjects(prev => prev.map(p => p.id === editingProject.id ? { ...merged, filePassword: "" } : p));
        setEditingProject(null);
        loadStorageQuota();
        setEditForm({});
      } else {
        const json = await res.json().catch(() => null);
        setSaveEditError(json?.error?.message ?? "Failed to save changes.");
      }
    } finally {
      setSavingEdit(false);
    }
  };

  const checkProjectSlugAvailability = async (value: string) => {
    if (!editingProject) return;
    const trimmed = value.trim();
    if (!trimmed) return;
    setProjectSlugCheck({ checking: true, checkedValue: trimmed, available: false, suggestions: [] });
    try {
      const res = await fetch(`/api/v1/projects/check-slug?slug=${encodeURIComponent(trimmed)}&projectId=${editingProject.id}`);
      const json = await res.json().catch(() => ({ data: null }));
      if (json.data) {
        setProjectSlugCheck({ checking: false, checkedValue: trimmed, available: json.data.available, suggestions: json.data.suggestions ?? [] });
      } else {
        setProjectSlugCheck(null);
      }
    } catch {
      setProjectSlugCheck(null);
    }
  };

  const submitProjectSlugChange = async (value: string) => {
    if (!editingProject) return;
    setUrlChangeBusy(true);
    setUrlChangeError("");
    try {
      const res = await fetch(`/api/v1/projects/${editingProject.id}/url-change-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestedValue: value }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setUrlChangeError(json?.error?.message ?? "Couldn't submit that URL change.");
        return;
      }
      if (json.data.outcome === "applied") {
        setTempProjectSlug(json.data.value);
        setSlugChangedOnce(true);
        setProjectSlugCheck(null);
        setEditForm((f) => ({ ...f, projectSlug: json.data.value }));
        setProjects((prev) => prev.map((p) => (p.id === editingProject.id ? { ...p, projectSlug: json.data.value } : p)));
      } else if (json.data.outcome === "requested") {
        setPendingSlugRequest(json.data.value);
      }
    } catch {
      setUrlChangeError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setUrlChangeBusy(false);
    }
  };

  const cancelProjectSlugChange = async () => {
    if (!editingProject) return;
    setUrlChangeBusy(true);
    setUrlChangeError("");
    try {
      await fetch(`/api/v1/projects/${editingProject.id}/url-change-request`, { method: "DELETE" });
      setPendingSlugRequest(null);
      setTempProjectSlug(editForm.projectSlug ?? "");
    } finally {
      setUrlChangeBusy(false);
    }
  };

  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const deleteProject = async (id: string) => {
    setDeletingId(id);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/v1/projects/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setDeleteError(json?.error?.message ?? "Failed to delete this project. Please try again.");
        return;
      }
      setProjects(prev => prev.filter(p => p.id !== id));
      setConfirmDeleteId(null);
      loadStorageQuota();
    } finally {
      setDeletingId(null);
    }
  };

  const allProjectYears = [
    "All",
    ...Array.from(new Set(projects.map(p => (p.year.match(/\d{4}/) || [])[0]).filter((y): y is string => !!y)))
      .sort((a, b) => Number(b) - Number(a)),
  ];

  const filtered = projects.filter(p => {
    const matchStatus = filterStatus === "All" || p.status === filterStatus;
    const matchYear = filterYear === "All" || (p.year.match(/\d{4}/) || [])[0] === filterYear;
    const matchSearch = !searchQuery ||
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.genre.join(", ").toLowerCase().includes(searchQuery.toLowerCase());
    return matchStatus && matchYear && matchSearch;
  });

  const totalItems = filtered.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);

  const paginatedProjects = filtered.slice(startIndex, endIndex);

  const handlePosterUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    const sizeError = checkImageFile(file, IMAGE_SPECS.poster);
    setPosterUploadError(sizeError ?? "");
    if (sizeError) return;
    const url = await readFileAsDataUrl(file);
    setEditForm(f => ({ ...f, posterUrl: url }));
  };

  const handleCoverPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    const sizeError = checkImageFile(file, IMAGE_SPECS.landscape);
    setCoverPhotoUploadError(sizeError ?? "");
    if (sizeError) return;
    const url = await readFileAsDataUrl(file);
    setEditForm(f => ({ ...f, bannerImage: url }));
  };

  const handleAdditionalImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { ok: files, error } = filterImageFiles(Array.from(e.target.files || []), IMAGE_SPECS.gallery);
    if (error) alert(error);
    const dataUrls = await Promise.all(files.map(readFileAsDataUrl));
    setEditForm(f => ({ ...f, additionalImages: [...(f.additionalImages ?? []), ...dataUrls] }));
  };

  const removeAdditionalImage = (index: number) => {
    setEditForm(f => ({
      ...f,
      additionalImages: (f.additionalImages ?? []).filter((_, i) => i !== index),
    }));
  };

  const MAX_VIDEO_UPLOAD_MB = 2048;

  // Best-effort — removes an already-uploaded video so replacing/clearing a
  // field doesn't leave an orphaned file behind.
  const deleteUploadedVideo = (url: string) => {
    if (!isBunnyUrl(url) && !projectImageId(url)) return;
    fetch("/api/v1/creator/video-upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ link: url }),
    }).catch(() => {});
  };

  // Shared by the trailer and main-project file inputs — reads the file,
  // uploads it, and drops the resulting link straight into the same field a
  // pasted URL would go into.
  const uploadVideoFile = (
    file: File,
    field: "trailerUrl" | "screenerUrl",
    currentUrl: string,
    setUploading: (v: boolean) => void,
    setProgress: (pct: number) => void,
    setError: (msg: string) => void,
    setProcessing: (v: boolean) => void,
  ) => {
    setError("");
    if (file.size > MAX_VIDEO_UPLOAD_MB * 1024 * 1024) {
      setError(`Video must be under ${MAX_VIDEO_UPLOAD_MB}MB. For larger files, paste a link above instead.`);
      return;
    }
    const sizeMB = file.size / (1024 * 1024);
    if (storageQuota && !storageQuota.unlimited && storageQuota.remainingMB !== null && sizeMB > storageQuota.remainingMB) {
      setError(`Not enough storage left on your plan — ${(storageQuota.remainingMB / 1024).toFixed(2)} GB remaining.`);
      return;
    }
    if (currentUrl) deleteUploadedVideo(currentUrl);
    setUploading(true);
    setProgress(0);
    const sizeField = field === "trailerUrl" ? "trailerSizeMB" : "mainFileSizeMB";
    uploadMediaFile("/api/v1/creator/video-upload", file, setProgress)
      .then(({ link, sizeMB: uploadedMB }) => {
        setEditForm(f => ({ ...f, [field]: link, [sizeField]: uploadedMB }));
        loadStorageQuota();
        // The upload completing only means the bytes arrived — Bunny still
        // needs time to encode before the video is actually playable.
        setProcessing(true);
        pollVideoProcessing(link, {
          onReady: () => setProcessing(false),
          onFailed: () => {
            setProcessing(false);
            setError("We couldn't process that video. Please try a different file.");
          },
          onTimeout: () => setProcessing(false),
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't upload that video. Please try again."))
      .finally(() => {
        setUploading(false);
        setProgress(0);
      });
  };

  const updateCredit = (i: number, field: keyof Credit, val: string) => {
    setEditForm(f => {
      const credits = [...(f.credits ?? defaultCredits.map(c => ({ ...c })))];
      credits[i] = { ...credits[i], [field]: val };
      return { ...f, credits };
    });
  };

  const addCredit = () => {
    setEditForm(f => ({ ...f, credits: [...(f.credits ?? []), { role: "", name: "" }] }));
  };

  const removeCredit = (i: number) => {
    setEditForm(f => ({ ...f, credits: (f.credits ?? []).filter((_, idx) => idx !== i) }));
  };

  const updateAward = (i: number, field: keyof Award, val: string) => {
    setEditForm(f => {
      const awards = [...(f.awards ?? [{ ...defaultAward }])];
      awards[i] = { ...awards[i], [field]: val };
      return { ...f, awards };
    });
  };

  const addAward = () => {
    setEditForm(f => ({ ...f, awards: [...(f.awards ?? []), { ...defaultAward }] }));
  };

  const removeAward = (i: number) => {
    setEditForm(f => ({ ...f, awards: (f.awards ?? []).filter((_, idx) => idx !== i) }));
  };

  const inputClass = "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";

  return (
    <div className="space-y-6">
      {/* ── Edit Modal ── */}
      {editingProject && (
        <div
          role="dialog" aria-modal="true" aria-label="Edit project"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setEditingProject(null)}
        >
          <div
            className="relative w-full max-w-5xl bg-white dark:bg-[#0a0a0a] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[94vh]"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0 bg-white dark:bg-[#0a0a0a]">
              <div className="w-12 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                {editForm.posterUrl ? (
                  <img src={editForm.posterUrl} alt="poster" className="w-full h-full object-cover" />
                ) : (
                  <svg className="w-5 h-5 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                  </svg>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-black text-accent uppercase tracking-widest mb-0.5">Editing Project</p>
                <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white leading-tight truncate">
                  {editForm.title || editingProject.title}
                </h3>
              </div>
              <button
                onClick={() => setEditingProject(null)}
                aria-label="Close project editor"
                className="shrink-0 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-0.5 px-4 pt-3 pb-0 border-b border-slate-100 dark:border-slate-800 overflow-x-auto no-scrollbar shrink-0 bg-white dark:bg-[#0a0a0a]">
              {editTabs.map((t, i) => (
                <button
                  key={t.label}
                  onClick={() => setEditTab(i)}
                  className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold whitespace-nowrap border-b-2 transition-all -mb-px ${editTab === i
                    ? "border-primary text-accent"
                    : "border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
                    }`}
                >
                  <span className={editTab === i ? "text-accent" : "text-slate-400"}>{t.icon}</span>
                  {t.label}
                </button>
              ))}
            </div>

            {isProjectLocked && (
              <div className="flex items-start gap-2.5 px-6 py-3 bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-700/40 shrink-0">
                <svg className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                  <span className="font-bold">Title, synopsis, poster, cover photo, trailer, and main file are locked.</span> {lockedFieldNote} Everything else — credits, specs, awards, gallery, links — is still editable.
                </p>
              </div>
            )}

            {/* Modal Scrollable Body */}
            <div className="flex-1 overflow-y-auto no-scrollbar p-6">

              {/* ── Tab 0: Project Information ── */}
              {editTab === 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project Title (In English)</label>
                    <input type="text" value={editForm.title ?? ""} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Echoes of Silence" disabled={isProjectLocked} className={`${inputClass} disabled:opacity-60 disabled:cursor-not-allowed`} />

                    <label className="flex items-center gap-2 mt-2.5 cursor-pointer select-none w-fit">
                      <input
                        type="checkbox"
                        checked={editForm.hasOriginalTitle ?? false}
                        onChange={e => setEditForm(f => ({ ...f, hasOriginalTitle: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-accent focus:ring-primary/30"
                      />
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">This project has a non-English title</span>
                    </label>

                    {editForm.hasOriginalTitle && (
                      <div className="mt-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 space-y-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Original Title</label>
                          <input
                            type="text"
                            placeholder="e.g. Le Silence des Échos"
                            value={editForm.titleOriginal ?? ""}
                            onChange={e => setEditForm(f => ({ ...f, titleOriginal: e.target.value }))}
                            className={inputClass}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Show on project page</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">Displays next to the title in brackets on the public project page.</p>
                          </div>
                          <label className="relative shrink-0 inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editForm.showOriginalTitle ?? true}
                              onChange={e => setEditForm(f => ({ ...f, showOriginalTitle: e.target.checked }))}
                              className="sr-only peer"
                            />
                            <div className="w-10 h-5.5 bg-slate-200 dark:bg-slate-700 peer-checked:bg-primary rounded-full transition-all peer-focus:ring-2 peer-focus:ring-primary/20" />
                            <div className="absolute left-0.5 top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-all peer-checked:translate-x-4.5" />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project Type</label>
                    <select value={editForm.type ?? ""} onChange={e => {
                      const type = e.target.value;
                      // Categories / genres belong to the project type: keep only the picks that also exist under the new one.
                      const cats = projectTaxonomy.categoriesFor(type);
                      const gens = projectTaxonomy.genresFor(type);
                      setEditForm(f => ({
                        ...f,
                        type,
                        category: (f.category ?? []).filter(x => x === "Other" || cats.includes(x)),
                        genre: (f.genre ?? []).filter(x => x === "Other" || gens.includes(x)),
                      }));
                    }} className={inputClass}>
                      {projectTaxonomy.projectTypes.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <MultiSelectField
                      label="Project Category"
                      options={projectTaxonomy.categoriesFor(editForm.type)}
                      selected={editForm.category ?? []}
                      onChange={v => setEditForm(f => ({ ...f, category: v }))}
                      otherValue={editCategoryOther}
                      onOtherChange={v => setEditCategoryOther(v)}
                      placeholder="Add categories..."
                    />
                  </div>
                  <div className="md:col-span-2">
                    <MultiSelectField
                      label="Project Genres"
                      options={projectTaxonomy.genresFor(editForm.type)}
                      selected={editForm.genre ?? []}
                      onChange={v => setEditForm(f => ({ ...f, genre: v }))}
                      otherValue={editGenreOther}
                      onOtherChange={v => setEditGenreOther(v)}
                      placeholder="Add genres..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project Runtime (minutes)</label>
                    <input type="number" value={editForm.runtime ?? ""} onChange={e => setEditForm(f => ({ ...f, runtime: e.target.value }))} placeholder="e.g. 104" className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Completion Year</label>
                    <input type="number" value={editForm.year ?? ""} onChange={e => setEditForm(f => ({ ...f, year: e.target.value }))} placeholder="2026" className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Production Country</label>
                    <input type="text" value={editForm.country ?? ""} onChange={e => setEditForm(f => ({ ...f, country: e.target.value }))} placeholder="United States" className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project Language</label>
                    <input type="text" value={editForm.language ?? ""} onChange={e => setEditForm(f => ({ ...f, language: e.target.value }))} placeholder="English" className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Origin City</label>
                    <input type="text" value={editForm.city ?? ""} onChange={e => setEditForm(f => ({ ...f, city: e.target.value }))} placeholder="e.g. New York" className={inputClass} />
                  </div>

                  {/* Project Website */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project Website <span className="font-normal text-slate-400">(Optional)</span></label>
                    <input type="url" value={editForm.websiteUrl ?? ""} onChange={e => setEditForm(f => ({ ...f, websiteUrl: e.target.value }))} placeholder="https://yourproject.com" className={inputClass} />
                  </div>

                  {/* Social Links */}
                  <div className="md:col-span-2 pt-5 mt-2">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">Social Links</h3>
                        <p className="text-[11px] text-slate-400">Add up to 10 social media links for this project (Optional)</p>
                      </div>
                      {(!editForm.socialLinks || editForm.socialLinks.length < 10) && (
                        <button
                          type="button"
                          onClick={() => {
                            const currentLinks = editForm.socialLinks || [];
                            setEditForm(f => ({
                              ...f,
                              socialLinks: [...currentLinks, { platform: "Instagram", url: "" }]
                            }));
                          }}
                          className="text-xs font-bold text-accent hover:text-accent/80 flex items-center gap-1 transition-all"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                          </svg>
                          Add Link
                        </button>
                      )}
                    </div>

                    {(!editForm.socialLinks || editForm.socialLinks.length === 0) ? (
                      <p className="text-xs text-slate-400 italic">No social links added yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {editForm.socialLinks.map((link, idx) => (
                          <div key={idx} className="flex gap-3 items-center">
                            <div className="w-1/3 min-w-[120px]">
                              <select
                                value={link.platform}
                                onChange={(e) => {
                                  const updated = [...(editForm.socialLinks || [])];
                                  updated[idx] = { ...updated[idx], platform: e.target.value as SocialLink["platform"] };
                                  setEditForm(f => ({ ...f, socialLinks: updated }));
                                }}
                                className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-primary"
                              >
                                {["Twitter", "Facebook", "Instagram", "YouTube", "LinkedIn", "Pinterest", "Vimeo", "Threads", "X", "Snapchat", "Reddit"].map(plat => (
                                  <option key={plat} value={plat}>{plat}</option>
                                ))}
                              </select>
                            </div>
                            <div className="flex-1">
                              <input
                                type="url"
                                placeholder="https://..."
                                value={link.url}
                                onChange={(e) => {
                                  const updated = [...(editForm.socialLinks || [])];
                                  updated[idx] = { ...updated[idx], url: e.target.value };
                                  setEditForm(f => ({ ...f, socialLinks: updated }));
                                }}
                                className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const updated = (editForm.socialLinks || []).filter((_, i) => i !== idx);
                                setEditForm(f => ({ ...f, socialLinks: updated }));
                              }}
                              className="p-1.5 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Short Synopsis */}
                  <div className="md:col-span-2 pt-2">
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project Short Synopsis</label>
                    <textarea rows={3} value={editForm.synopsis ?? ""} onChange={e => setEditForm(f => ({ ...f, synopsis: e.target.value }))} placeholder="Brief 1–2 sentence description of your project..." disabled={isProjectLocked} className={`${inputClass} resize-none disabled:opacity-60 disabled:cursor-not-allowed`} />

                    <label className="flex items-center gap-2 mt-2.5 cursor-pointer select-none w-fit">
                      <input
                        type="checkbox"
                        checked={editForm.hasOriginalSynopsis ?? false}
                        onChange={e => setEditForm(f => ({ ...f, hasOriginalSynopsis: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-accent focus:ring-primary/30"
                      />
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">This project has a synopsis in its original language</span>
                    </label>

                    {editForm.hasOriginalSynopsis && (
                      <div className="mt-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 space-y-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Original Language Synopsis</label>
                          <textarea
                            rows={3}
                            placeholder="Brief description of your project in its original language..."
                            value={editForm.synopsisOriginal ?? ""}
                            onChange={e => setEditForm(f => ({ ...f, synopsisOriginal: e.target.value }))}
                            className={`${inputClass} resize-none`}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Show original language option</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">Adds a dropdown on the public project page to view the synopsis in its original language.</p>
                          </div>
                          <label className="relative shrink-0 inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editForm.showOriginalSynopsis ?? true}
                              onChange={e => setEditForm(f => ({ ...f, showOriginalSynopsis: e.target.checked }))}
                              className="sr-only peer"
                            />
                            <div className="w-10 h-5.5 bg-slate-200 dark:bg-slate-700 peer-checked:bg-primary rounded-full transition-all peer-focus:ring-2 peer-focus:ring-primary/20" />
                            <div className="absolute left-0.5 top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-all peer-checked:translate-x-4.5" />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Files & Attachments */}
                  <div className="md:col-span-2 pt-5 mt-2">
                    <div className="mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <input
                        type="text"
                        value={editAttachmentSectionLabel}
                        onChange={e => setEditAttachmentSectionLabel(e.target.value)}
                        className="bg-transparent text-[10px] font-black text-slate-400 uppercase tracking-widest focus:outline-none border-b border-transparent hover:border-slate-300 dark:hover:border-slate-600 focus:border-primary transition-all w-full"
                      />
                    </div>

                    {/* Add via link */}
                    <div className="flex gap-2 mb-3">
                      <div className="relative flex-1">
                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                        <input
                          type="url"
                          value={editAttachmentLinkInput}
                          onChange={e => setEditAttachmentLinkInput(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              const url = editAttachmentLinkInput.trim();
                              if (!url) return;
                              setEditForm(f => ({
                                ...f,
                                attachments: [...(f.attachments ?? []), { id: Date.now(), type: 'link', url, name: url, title: url }]
                              }));
                              setEditAttachmentLinkInput('');
                            }
                          }}
                          placeholder="Paste file/document URL and press Enter or Add"
                          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const url = editAttachmentLinkInput.trim();
                          if (!url) return;
                          setEditForm(f => ({
                            ...f,
                            attachments: [...(f.attachments ?? []), { id: Date.now(), type: 'link', url, name: url, title: url }]
                          }));
                          setEditAttachmentLinkInput('');
                        }}
                        className="px-4 py-2.5 text-xs font-bold rounded-lg bg-primary/10 text-accent hover:bg-primary/20 border border-primary/20 transition-all shrink-0"
                      >
                        Add Link
                      </button>
                    </div>

                    {/* Items list */}
                    {(editForm.attachments ?? []).length > 0 && (
                      <div className="space-y-2 mb-3">
                        {(editForm.attachments ?? []).map((item, idx) => (
                          <div
                            key={item.id}
                            draggable
                            onDragStart={() => setDraggedEditAttachmentIndex(idx)}
                            onDragOver={e => e.preventDefault()}
                            onDrop={() => {
                              if (draggedEditAttachmentIndex === null || draggedEditAttachmentIndex === idx) return;
                              const updated = [...(editForm.attachments ?? [])];
                              const [moved] = updated.splice(draggedEditAttachmentIndex, 1);
                              updated.splice(idx, 0, moved);
                              setEditForm(f => ({ ...f, attachments: updated }));
                              setDraggedEditAttachmentIndex(null);
                            }}
                            onDragEnd={() => setDraggedEditAttachmentIndex(null)}
                            className={`flex items-center gap-3 p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-800/40 transition-all ${draggedEditAttachmentIndex === idx ? 'opacity-40 border-dashed border-primary' : 'border-slate-200 dark:border-slate-700'}`}
                          >
                            <div className="cursor-grab active:cursor-grabbing text-slate-300 dark:text-slate-600 hover:text-slate-500 shrink-0 select-none">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" /></svg>
                            </div>
                            <div className="w-10 h-10 rounded-md bg-amber-500/10 flex items-center justify-center shrink-0">
                              <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <input
                                type="text"
                                value={item.title ?? item.name}
                                onChange={(e) => {
                                  const updated = [...(editForm.attachments ?? [])];
                                  updated[idx] = { ...updated[idx], title: e.target.value };
                                  setEditForm(f => ({ ...f, attachments: updated }));
                                }}
                                placeholder="Set file title..."
                                className="w-full bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-600 focus:border-primary focus:outline-none text-xs font-semibold text-slate-800 dark:text-white pb-0.5 transition-all"
                              />
                              <p className="text-[10px] text-slate-400 truncate mt-0.5">{item.name} · {item.type === 'link' ? 'External link' : 'Uploaded file'}</p>
                            </div>
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full shrink-0 ${item.type === 'link' ? 'bg-primary/10 text-accent' : 'bg-amber-500/10 text-amber-500'}`}>
                              {item.type === 'link' ? 'LINK' : 'FILE'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditForm(f => ({
                                  ...f,
                                  attachments: (f.attachments ?? []).filter(i => i.id !== item.id)
                                }));
                              }}
                              className="p-1.5 text-slate-300 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all shrink-0"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                          </div>
                        ))}
                        <p className="text-[10px] text-slate-400 text-center mt-1">Drag items to reorder</p>
                      </div>
                    )}

                    {/* Add via file upload */}
                    <label className="block cursor-pointer">
                      <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-4 text-center hover:border-primary/50 hover:bg-primary/2 transition-all group">
                        <svg className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1 group-hover:text-accent/40 transition-colors" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                        <p className="text-xs font-bold text-slate-500">Click to attach press kits, EPKs, scripts or documents</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">PDF, DOC, ZIP — Select multiple at once</p>
                      </div>
                      <input
                        type="file"
                        multiple
                        className="hidden"
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []);
                          e.target.value = '';
                          const items = await Promise.all(files.map(async f => ({
                            id: Date.now() + Math.random(),
                            type: 'file' as const,
                            url: await readFileAsDataUrl(f),
                            name: f.name,
                            title: f.name
                          })));
                          setEditForm(f => ({
                            ...f,
                            attachments: [...(f.attachments ?? []), ...items]
                          }));
                        }}
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* ── Tab 1: Credits ── */}
              {editTab === 1 && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-400">Add the key creative team members for this project.</p>
                  {(editForm.credits ?? defaultCredits).map((credit, i) => (
                    <div
                      key={i}
                      draggable={isCreditDragEnabled}
                      onDragStart={() => setDraggedCreditIndex(i)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleCreditDrop(i)}
                      onDragEnd={() => {
                        setDraggedCreditIndex(null);
                        setIsCreditDragEnabled(false);
                      }}
                      className={`flex gap-3 items-end rounded-lg transition-all border border-transparent ${draggedCreditIndex === i ? "opacity-45 border-dashed border-primary bg-primary/5" : ""}`}
                    >
                      {(editForm.credits ?? defaultCredits).length > 1 && (
                        <div
                          onMouseDown={() => setIsCreditDragEnabled(true)}
                          onMouseUp={() => setIsCreditDragEnabled(false)}
                          className="mb-0.5 p-2.5 text-slate-400 hover:text-accent cursor-grab active:cursor-grabbing transition-all select-none shrink-0"
                          title="Drag to reorder"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
                          </svg>
                        </div>
                      )}
                      <div className="w-40 shrink-0">
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Role</label>
                        <input
                          type="text"
                          value={credit.role}
                          onChange={e => updateCredit(i, "role", e.target.value)}
                          placeholder="e.g. Director"
                          className={inputClass}
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Full Name</label>
                        <input
                          type="text"
                          value={credit.name}
                          onChange={e => updateCredit(i, "name", e.target.value)}
                          placeholder={`Enter ${credit.role || "name"}`}
                          className={inputClass}
                        />
                      </div>
                      {(editForm.credits ?? defaultCredits).length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeCredit(i)}
                          className="mb-0.5 p-2.5 text-slate-300 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all shrink-0"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      )}
                    </div>
                  ))}
                  <button type="button" onClick={addCredit} className="btn-ghost text-xs px-4 py-2 flex items-center gap-1.5 mt-1">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                    Add Credit
                  </button>

                  {/* Profile designation — same picker as project creation */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Show this project in my profile as
                    </label>
                    <p className="text-[11px] text-slate-400 mb-3">Your project will appear under this role on your public profile (e.g. &quot;As Director&quot;).</p>
                    <div className="flex flex-wrap gap-2">
                      {[...new Set((editForm.credits ?? defaultCredits).map(c => c.role).filter(Boolean))].map((role) => {
                        const selected = (editForm.profileRoles ?? []).includes(role);
                        return (
                          <button
                            key={role}
                            type="button"
                            onClick={() => setEditForm(f => {
                              const current = f.profileRoles ?? [];
                              return { ...f, profileRoles: current.includes(role) ? current.filter(r => r !== role) : [...current, role] };
                            })}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${selected
                              ? "bg-primary border-primary text-white"
                              : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary hover:text-accent"
                              }`}
                          >
                            As {role}
                          </button>
                        );
                      })}
                      {(editForm.credits ?? defaultCredits).every(c => !c.role) && (
                        <p className="text-[11px] text-slate-400 italic">Add roles above to select your designation.</p>
                      )}
                    </div>
                    {(editForm.profileRoles ?? []).length > 0 && (
                      <p className="mt-2 text-[11px] text-accent font-bold">
                        This project will appear under {(editForm.profileRoles ?? []).map(r => `"As ${r}"`).join(", ")} on your profile.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* ── Tab 2: Specifications ── */}
              {editTab === 2 && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-400">Add or edit specifications for this project (e.g., Aspect Ratio, Frame Rate, Sound Format).</p>
                  {(editForm.specs ?? []).map((spec, i) => (
                    <div
                      key={i}
                      draggable={isEditSpecDragEnabled}
                      onDragStart={() => setDraggedEditSpecIndex(i)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleEditSpecDrop(i)}
                      onDragEnd={() => {
                        setDraggedEditSpecIndex(null);
                        setIsEditSpecDragEnabled(false);
                      }}
                      className={`flex gap-3 items-end rounded-lg transition-all border border-transparent ${draggedEditSpecIndex === i ? "opacity-45 border-dashed border-primary bg-primary/5" : ""}`}
                    >
                      {(editForm.specs ?? []).length > 1 && (
                        <div
                          onMouseDown={() => setIsEditSpecDragEnabled(true)}
                          onMouseUp={() => setIsEditSpecDragEnabled(false)}
                          className="mb-0.5 p-2.5 text-slate-400 hover:text-accent cursor-grab active:cursor-grabbing transition-all select-none shrink-0"
                          title="Drag to reorder"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
                          </svg>
                        </div>
                      )}
                      <div className="w-48 shrink-0">
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Specification Key</label>
                        <input
                          type="text"
                          value={spec.key}
                          onChange={(e) => updateEditSpecItem(i, 'key', e.target.value)}
                          placeholder="e.g. Aspect Ratio"
                          className={`${inputClass} px-3.5 py-2.5`}
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Value</label>
                        <input
                          type="text"
                          value={spec.value}
                          onChange={(e) => updateEditSpecItem(i, 'value', e.target.value)}
                          placeholder="e.g. 16:9"
                          className={`${inputClass} px-3.5 py-2.5`}
                        />
                      </div>
                      {(editForm.specs ?? []).length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeEditSpecItem(i)}
                          className="mb-0.5 p-2.5 text-slate-300 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all shrink-0"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addEditSpecItem}
                    className="btn-ghost text-xs px-4 py-2 flex items-center gap-1.5 mt-1"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    Add Specification
                  </button>
                </div>
              )}

              {/* ── Tab 3: Awards / Selections ── */}
              {editTab === 3 && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-400">List any awards or official selections this project has received.</p>
                  {(editForm.awards ?? [{ ...defaultAward }]).map((award, i) => (
                    <div
                      key={i}
                      draggable={isAwardDragEnabled}
                      onDragStart={() => setDraggedAwardIndex(i)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleAwardDrop(i)}
                      onDragEnd={() => {
                        setDraggedAwardIndex(null);
                        setIsAwardDragEnabled(false);
                      }}
                      className={`bg-slate-50 dark:bg-slate-800/40 rounded-lg p-4 border transition-all ${draggedAwardIndex === i ? "opacity-45 border-dashed border-primary" : "border-slate-200 dark:border-slate-700"} space-y-4`}
                    >
                      {/* Header row with drag handle and remove button */}
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800/80">
                        <div className="flex items-center gap-1.5 text-slate-400 select-none">
                          {(editForm.awards ?? [{ ...defaultAward }]).length > 1 && (
                            <div
                              onMouseDown={() => setIsAwardDragEnabled(true)}
                              onMouseUp={() => setIsAwardDragEnabled(false)}
                              className="cursor-grab active:cursor-grabbing hover:text-accent p-1"
                              title="Drag to reorder"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
                              </svg>
                            </div>
                          )}
                          <span className="text-[10px] font-bold uppercase tracking-wider">Award #{i + 1}</span>
                        </div>
                        {(editForm.awards ?? [{ ...defaultAward }]).length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeAward(i)}
                            className="p-1.5 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all"
                            title="Remove Award"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="md:col-span-2">
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Festival Name</label>
                          <input type="text" value={award.festival} onChange={e => updateAward(i, "festival", e.target.value)} placeholder="e.g. Sundance Film Festival" className={inputClass} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Status / Type</label>
                          <input
                            type="text"
                            value={award.type}
                            onChange={e => updateAward(i, "type", e.target.value)}
                            placeholder="e.g. Winner, Nominee, Official Selection"
                            className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary text-slate-800 dark:text-white placeholder:text-slate-400"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Award / Selection Category</label>
                          <input type="text" value={award.category} onChange={e => updateAward(i, "category", e.target.value)} placeholder="e.g. Best Director, Official Selection..." className={inputClass} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Year</label>
                          <input type="number" value={award.year} onChange={e => updateAward(i, "year", e.target.value)} placeholder="2026" className={inputClass} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Date <span className="font-normal text-slate-400">(Optional)</span></label>
                          <input type="text" value={award.date || ""} onChange={e => updateAward(i, "date", e.target.value)} placeholder="e.g. Jun 12, 2024" className={inputClass} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Country <span className="font-normal text-slate-400">(Optional)</span></label>
                          <input type="text" value={award.country || ""} onChange={e => updateAward(i, "country", e.target.value)} placeholder="e.g. United States" className={inputClass} />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">City / Place <span className="font-normal text-slate-400">(Optional)</span></label>
                          <input type="text" value={award.place || ""} onChange={e => updateAward(i, "place", e.target.value)} placeholder="e.g. New York, NY" className={inputClass} />
                        </div>
                      </div>
                    </div>
                  ))}
                  <button type="button" onClick={addAward} className="btn-ghost text-xs px-4 py-2 flex items-center gap-1.5 mt-1">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                    Add Award / Selection
                  </button>
                </div>
              )}

              {/* ── Tab 4: News ── */}
              {editTab === 4 && (
                <div className="space-y-6">
                  {/* News section */}
                  <div className="pt-4 mt-2">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">News</p>
                        <p className="text-xs text-slate-400">Add press news, reviews or feature publications for this project (Optional)</p>
                      </div>
                      <button
                        type="button"
                        onClick={addEditNewsItem}
                        className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent flex items-center gap-1.5 transition-all shrink-0"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                        Add News
                      </button>
                    </div>

                    {(editForm.news ?? []).length === 0 ? (
                      <p className="text-xs text-slate-400 italic py-2">No News added yet.</p>
                    ) : (
                      <div className="space-y-4">
                        {(editForm.news ?? []).map((item, idx) => (
                          <div
                            key={item.id}
                            draggable
                            onDragStart={() => setDraggedEditNewsIndex(idx)}
                            onDragOver={e => e.preventDefault()}
                            onDrop={() => handleEditNewsDrop(idx)}
                            onDragEnd={() => setDraggedEditNewsIndex(null)}
                            className={`glass rounded-lg p-4 space-y-4 relative transition-all border ${draggedEditNewsIndex === idx ? 'opacity-40 border-dashed border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-700/80'}`}
                          >
                            {/* Header row with drag handle and remove button */}
                            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800/80">
                              <div className="flex items-center gap-1.5 text-slate-400 select-none">
                                <div className="cursor-grab active:cursor-grabbing hover:text-accent p-1">
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" /></svg>
                                </div>
                                <span className="text-[10px] font-bold uppercase tracking-wider">News #{idx + 1}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeEditNewsItem(item.id)}
                                className="p-1.5 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all"
                                title="Remove News"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                              </button>
                            </div>

                            {/* Core Fields */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">News Name</label>
                                <input
                                  type="text"
                                  placeholder="e.g. A Masterpiece of Modern Cinema"
                                  value={item.newsName}
                                  onChange={(e) => updateEditNewsItem(item.id, 'newsName', e.target.value)}
                                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Publisher Name</label>
                                <input
                                  type="text"
                                  placeholder="e.g. The Hollywood Reporter"
                                  value={item.publisherName}
                                  onChange={(e) => updateEditNewsItem(item.id, 'publisherName', e.target.value)}
                                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                                />
                              </div>
                              <div className="md:col-span-2">
                                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">News URL</label>
                                <input
                                  type="url"
                                  placeholder="https://..."
                                  value={item.newsUrl}
                                  onChange={(e) => updateEditNewsItem(item.id, 'newsUrl', e.target.value)}
                                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                                />
                              </div>

                              {/* Thumbnail Section */}
                              <div className="md:col-span-2">
                                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Thumbnail Image</label>
                                <div className="flex flex-col sm:flex-row gap-3">
                                  <div className="w-16 h-16 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                                    {item.thumbnailUrl ? (
                                      <img src={item.thumbnailUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                                    ) : (
                                      <svg className="w-6 h-6 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>
                                    )}
                                  </div>
                                  <div className="flex-1 space-y-2">
                                    <div className="relative">
                                      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                                      <input
                                        type="url"
                                        placeholder="Paste image URL (https://...)"
                                        value={item.thumbnailUrl}
                                        onChange={(e) => updateEditNewsItem(item.id, 'thumbnailUrl', e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                                      />
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or</span>
                                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                                    </div>
                                    <label className="block cursor-pointer">
                                      <div className="border border-dashed border-slate-200 dark:border-slate-700 rounded-lg py-1.5 text-center hover:border-primary/50 hover:bg-primary/2 transition-all">
                                        <p className="text-[11px] font-bold text-slate-500">Upload thumbnail image</p>
                                        <ImageSpecHint spec={IMAGE_SPECS.landscape} />
                                      </div>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={async (e) => {
                                          const file = e.target.files?.[0];
                                          e.target.value = "";
                                          const sizeError = file && checkImageFile(file, IMAGE_SPECS.landscape);
                                          if (sizeError) { alert(sizeError); return; }
                                          if (file) {
                                            updateEditNewsItem(item.id, 'thumbnailUrl', await readFileAsDataUrl(file));
                                          }
                                        }}
                                      />
                                    </label>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                        <p className="text-[10px] text-slate-400 text-center mt-1">Drag news to reorder</p>
                      </div>
                    )}

                  </div>
                </div>
              )}

              {/* ── Tab 5: Media Upload ── */}
              {editTab === 5 && (
                <div className="space-y-6">
                  <p className="text-xs text-slate-400">Upload or link all media assets for your project listing.</p>

                  {/* Project Poster */}
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">Project Poster</p>
                    <div className="flex gap-4 items-start">
                      <div className="w-24 h-36 rounded-xl overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center relative group">
                        {editForm.posterUrl ? (
                          <>
                            <img src={editForm.posterUrl} alt="poster preview" className="w-full h-full object-cover" />
                            {!isProjectLocked && (
                              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <button onClick={() => setEditForm(f => ({ ...f, posterUrl: "" }))} className="p-1.5 bg-[#e22635] rounded-lg text-white">
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                                </button>
                              </div>
                            )}
                          </>
                        ) : (
                          <svg className="w-7 h-7 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        )}
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className="relative">
                          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                          <input type="url" value={editForm.posterUrl ?? ""} onChange={e => setEditForm(f => ({ ...f, posterUrl: e.target.value }))} placeholder="Paste poster image URL" disabled={isProjectLocked} className={`${inputClass} pl-9 disabled:opacity-60 disabled:cursor-not-allowed`} />
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or upload</span>
                          <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                        </div>
                        <label className={`block ${isProjectLocked ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
                          <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-4 text-center hover:border-primary/50 hover:bg-primary/2 transition-all">
                            <p className="text-xs font-bold text-slate-500">Click to upload poster</p>
                            <ImageSpecHint spec={IMAGE_SPECS.poster} />
                          </div>
                          <input type="file" accept="image/*" disabled={isProjectLocked} className="hidden" onChange={handlePosterUpload} />
                        </label>
                        {posterUploadError && <p className="text-[11px] text-red-500">{posterUploadError}</p>}
                      </div>
                    </div>
                  </div>

                  {/* Project Cover Photo */}
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">Project Cover Photo</p>
                    <div className="space-y-2">
                      <div className="relative">
                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                        <input type="url" value={editForm.bannerImage ?? ""} onChange={e => setEditForm(f => ({ ...f, bannerImage: e.target.value }))} placeholder="Paste cover photo URL" disabled={isProjectLocked} className={`${inputClass} pl-9 disabled:opacity-60 disabled:cursor-not-allowed`} />
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or upload</span>
                        <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                      </div>
                      <label className={`block ${isProjectLocked ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
                        <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-4 text-center hover:border-primary/50 hover:bg-primary/2 transition-all">
                          <p className="text-xs font-bold text-slate-500">Click to upload cover photo</p>
                          <ImageSpecHint spec={IMAGE_SPECS.landscape} />
                        </div>
                        <input type="file" accept="image/*" disabled={isProjectLocked} className="hidden" onChange={handleCoverPhotoUpload} />
                      </label>
                      {coverPhotoUploadError && <p className="text-[11px] text-red-500">{coverPhotoUploadError}</p>}
                    </div>
                  </div>

                  {/* Gallery Images with link + drag */}
                  <GalleryMediaSection
                    title="Gallery Images"
                    fileAccept="image/*"
                    uploadLabel="Upload stills, BTS or promotional images"
                    linkPlaceholder="Paste image URL and press Enter or Add"
                    items={editForm.additionalImages ?? []}
                    onAddLink={(url) => setEditForm(f => ({ ...f, additionalImages: [...(f.additionalImages ?? []), url] }))}
                    onAddFiles={async (files) => {
                      const dataUrls = await Promise.all(files.map(readFileAsDataUrl));
                      setEditForm(f => ({ ...f, additionalImages: [...(f.additionalImages ?? []), ...dataUrls] }));
                    }}
                    onRemove={(idx) => setEditForm(f => ({ ...f, additionalImages: (f.additionalImages ?? []).filter((_, i) => i !== idx) }))}
                    onReorder={(from, to) => {
                      const updated = [...(editForm.additionalImages ?? [])];
                      const [moved] = updated.splice(from, 1);
                      updated.splice(to, 0, moved);
                      setEditForm(f => ({ ...f, additionalImages: updated }));
                    }}
                    isImage
                  />

                  {/* Project Demo */}
                  <div className="mt-6 border-t border-slate-100 dark:border-slate-800/80 pt-5">
                    <VideoUploadField
                      label="Project Demo"
                      description="Visitors to your project page can see this demo. Keep the full project separate."
                      urlPlaceholder="Paste a video, audio or file sharing URL"
                      value={editForm.trailerUrl ?? ""}
                      onValueChange={(v) => setEditForm(f => ({ ...f, trailerUrl: v }))}
                      uploading={trailerUploading}
                      uploadProgress={trailerUploadProgress}
                      processing={trailerProcessing}
                      error={trailerUploadError}
                      onFileSelect={(file) => uploadVideoFile(file, "trailerUrl", editForm.trailerUrl ?? "", setTrailerUploading, setTrailerUploadProgress, setTrailerUploadError, setTrailerProcessing)}
                      onRemove={() => { deleteUploadedVideo(editForm.trailerUrl ?? ""); setEditForm(f => ({ ...f, trailerUrl: "" })); }}
                      accept="video/*"
                      fileHint={`MP4, MOV, AVI — Max ${MAX_VIDEO_UPLOAD_MB}MB`}
                      isUploadedUrl={url => isBunnyUrl(url) || !!projectImageId(url)}
                      disabled={isProjectLocked}
                    />
                  </div>

                  {/* Main Project Upload */}
                  <div className="mt-6 border-t border-slate-100 dark:border-slate-800/80 pt-5">
                    <VideoUploadField
                      label="Main Project Upload"
                      description="Full project for submissions. Check file privacy and the host’s viewing permissions."
                      urlPlaceholder="Paste a video, audio or file sharing URL"
                      value={editForm.screenerUrl ?? ""}
                      onValueChange={(v) => setEditForm(f => ({ ...f, screenerUrl: v }))}
                      uploading={mainVideoUploading}
                      uploadProgress={mainVideoUploadProgress}
                      processing={mainVideoProcessing}
                      error={mainVideoUploadError}
                      onFileSelect={(file) => uploadVideoFile(file, "screenerUrl", editForm.screenerUrl ?? "", setMainVideoUploading, setMainVideoUploadProgress, setMainVideoUploadError, setMainVideoProcessing)}
                      onRemove={() => { deleteUploadedVideo(editForm.screenerUrl ?? ""); setEditForm(f => ({ ...f, screenerUrl: "" })); }}
                      accept="video/*"
                      fileHint={`MP4, MOV — Max ${MAX_VIDEO_UPLOAD_MB}MB`}
                      isUploadedUrl={url => isBunnyUrl(url) || !!projectImageId(url)}
                      disabled={isProjectLocked}
                    />
                  </div>
                </div>
              )}

              {/* ── Tab 6: Publish ── */}
              {editTab === 6 && (
                <div className="space-y-7">
                  <p className="text-xs text-slate-400">Configure your project visibility and access control settings to publish it.</p>
                  {/* Project Page URL */}
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Project Page URL</p>
                    {slugChangedOnce ? (
                      <>
                        <p className="text-xs text-slate-400 mb-3">You&apos;ve already used your one free URL change. Further changes require administrator review and approval before they go live.</p>
                        <div className="flex rounded-lg shadow-sm max-w-xl mb-2">
                          <span className="inline-flex items-center px-3.5 rounded-l-lg border border-r-0 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0">
                            boxofficezone.com/projects/
                          </span>
                          <input
                            type="text"
                            disabled={!!pendingSlugRequest}
                            value={tempProjectSlug}
                            onChange={e => setTempProjectSlug(e.target.value)}
                            className="flex-1 min-w-0 block w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-r-lg text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                          />
                        </div>
                        {tempProjectSlug && (
                          <p className="text-[10px] text-slate-400 mt-1">
                            Preview: <span className="font-semibold text-accent underline font-mono">boxofficezone.com/projects/{tempProjectSlug.trim()}</span>
                          </p>
                        )}

                        {urlChangeError && <p className="text-[11px] text-red-500 mt-1">{urlChangeError}</p>}

                        {pendingSlugRequest && (
                          <div className="mt-3 max-w-md p-3 bg-amber-500/10 dark:bg-amber-500/5 border border-amber-500/20 rounded-lg space-y-2">
                            <div className="flex items-start gap-2">
                              <svg className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                              </svg>
                              <div className="text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                                <span className="font-bold text-amber-600 dark:text-amber-500 block">URL Change Request Pending</span>
                                Waiting for admin to approve change to <code className="font-bold text-slate-700 dark:text-slate-300">{pendingSlugRequest}</code>.
                              </div>
                            </div>
                            <button
                              onClick={cancelProjectSlugChange}
                              disabled={urlChangeBusy}
                              className="text-[10px] font-bold text-[#e22635] hover:underline text-left block disabled:opacity-50"
                            >
                              Cancel Change Request
                            </button>
                          </div>
                        )}

                        {!pendingSlugRequest && tempProjectSlug !== (editForm.projectSlug ?? "") && (
                          <button
                            onClick={() => { if (tempProjectSlug.trim()) submitProjectSlugChange(tempProjectSlug.trim()); }}
                            disabled={urlChangeBusy}
                            className="mt-3 max-w-md w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-500/90 text-white text-xs font-bold transition-all shadow-xs disabled:opacity-50"
                          >
                            {urlChangeBusy ? "Submitting…" : "Request Change"}
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        <p className="text-xs text-slate-400 mb-3">You can change your project&apos;s URL <strong>one time</strong> for free — after that, further changes need admin approval. Check availability before saving.</p>
                        <div className="flex rounded-lg shadow-sm max-w-xl mb-2">
                          <span className="inline-flex items-center px-3.5 rounded-l-lg border border-r-0 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0">
                            boxofficezone.com/projects/
                          </span>
                          <input
                            type="text"
                            value={tempProjectSlug}
                            onChange={e => { setTempProjectSlug(e.target.value); setProjectSlugCheck(null); }}
                            className="flex-1 min-w-0 block w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-r-lg text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                          />
                        </div>

                        {tempProjectSlug !== (editForm.projectSlug ?? "") && (
                          <button
                            type="button"
                            onClick={() => checkProjectSlugAvailability(tempProjectSlug)}
                            disabled={!tempProjectSlug.trim() || projectSlugCheck?.checking}
                            className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent disabled:opacity-50 transition-all"
                          >
                            {projectSlugCheck?.checking ? "Checking…" : "Check Availability"}
                          </button>
                        )}

                        {projectSlugCheck && projectSlugCheck.checkedValue === tempProjectSlug.trim() && !projectSlugCheck.checking && (
                          projectSlugCheck.available ? (
                            <p className="text-[11px] font-bold text-[#1cac78] mt-2 flex items-center gap-1.5">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                              Available — save to confirm this URL.
                            </p>
                          ) : (
                            <div className="mt-2">
                              <p className="text-[11px] font-bold text-[#e22635]">That URL is already taken. Try one of these:</p>
                              <div className="flex flex-wrap gap-2 mt-1.5">
                                {projectSlugCheck.suggestions.map(s => (
                                  <button
                                    key={s}
                                    type="button"
                                    onClick={() => { setTempProjectSlug(s); checkProjectSlugAvailability(s); }}
                                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:border-primary/50 hover:text-accent transition-all"
                                  >
                                    {s}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )
                        )}

                        {tempProjectSlug && (
                          <p className="text-[10px] text-slate-400 mt-2">
                            Preview: <span className="font-semibold text-accent underline font-mono">boxofficezone.com/projects/{tempProjectSlug.trim()}</span>
                          </p>
                        )}

                        {urlChangeError && <p className="text-[11px] text-red-500 mt-2">{urlChangeError}</p>}

                        {tempProjectSlug.trim() && tempProjectSlug !== (editForm.projectSlug ?? "") && (
                          <button
                            type="button"
                            onClick={() => submitProjectSlugChange(tempProjectSlug.trim())}
                            disabled={urlChangeBusy || (projectSlugCheck?.checkedValue === tempProjectSlug.trim() && !projectSlugCheck.available)}
                            className="mt-3 max-w-md w-full py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-bold transition-all shadow-xs disabled:opacity-50"
                          >
                            {urlChangeBusy ? "Saving…" : "Save URL"}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                  {/* Project File Privacy */}
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Project File Privacy</p>
                    <p className="text-xs text-slate-400 mb-3">Who can access and view the uploaded project files?</p>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      {[
                        { value: "public", label: "Public", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, desc: "Anyone with the link can view" },
                        { value: "private", label: "Private", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>, desc: "Only you can view the file" },
                        { value: "festival", label: "Festival Orgs Only", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>, desc: "Accessible only to festival programmers" },
                        { value: "password", label: "Password Protected", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>, desc: "My Project Page displays my project details publicly (trailer, photos, bio, specs), but my project file is visible only to festivals and people with a password." },
                      ].map((opt) => {
                        const isSelected = (editForm.filePrivacy || "private") === opt.value;
                        const locked = opt.value === "password" && !canUsePasswordProtection && !isSelected;
                        return (
                          <div
                            key={opt.value}
                            onClick={() => (locked ? onNavigate?.("upgrade") : setEditForm(f => ({ ...f, filePrivacy: opt.value as Project["filePrivacy"] })))}
                            className={`relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 text-center cursor-pointer transition-all group ${locked ? "opacity-60 hover:opacity-100" : "hover:border-primary/40 hover:bg-primary/3"} ${isSelected ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700"}`}
                          >
                            {locked && (
                              <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-wider text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded">Pro</span>
                            )}
                            <span className={`transition-colors ${isSelected ? "text-accent" : "text-slate-400 group-hover:text-accent"}`}>{opt.icon}</span>
                            <p className="text-xs font-black text-slate-700 dark:text-slate-200">{opt.label}</p>
                            <p className="text-[10px] text-slate-400 leading-snug">{locked ? "Upgrade to Pro or Premium to password-protect your file." : opt.desc}</p>
                          </div>
                        );
                      })}
                    </div>

                    {editForm.filePrivacy === "password" && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-4 max-w-md"
                      >
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project File Password</label>
                        <div className="relative">
                          <input
                            type={showEditPassword ? "text" : "password"}
                            autoComplete="new-password"
                            placeholder={editingProject?.filePrivacy === "password" ? "Leave blank to keep the current password" : "Enter password for file access"}
                            value={editForm.filePassword ?? ""}
                            onChange={(e) => setEditForm(f => ({ ...f, filePassword: e.target.value }))}
                            className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-3.5 pr-10 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowEditPassword(!showEditPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-accent transition-all"
                          >
                            {showEditPassword ? (
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                              </svg>
                            ) : (
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.644C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.43 0 .644C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              </svg>
                            )}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </div>

                  {/* Project Overall Visibility */}
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Project Visibility</p>
                    <p className="text-xs text-slate-400 mb-3">Control how your project appears in the public directory.</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                      {[
                        { value: "Public", label: "Public", desc: "Listed publicly for all", color: "text-[#1cac78]" },
                        { value: "Private", label: "Private", desc: "Hidden from public", color: "text-slate-500" },
                        { value: "Draft", label: "Draft", desc: "Saved, not published", color: "text-amber-500" },
                        { value: "festival", label: "Festival Orgs", desc: "Visible to festival orgs only", color: "text-accent" },
                      ].map((opt) => {
                        const locked = opt.value === "Public" && !isVerified;
                        return (
                          <div
                            key={opt.value}
                            onClick={() => { if (opt.value !== "festival" && !locked) setEditForm(f => ({ ...f, status: opt.value as Project["status"], visibility: opt.value === "Public" ? "Public" : "Private" })); }}
                            title={locked ? "Verify your creator account to publish projects publicly." : undefined}
                            className={`p-3.5 rounded-xl border-2 text-center transition-all ${locked ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:border-primary/40 hover:bg-primary/3"} ${(editForm.visibility === "Public" && opt.value === "Public") ||
                              (editForm.status === "Draft" && opt.value === "Draft") ||
                              (editForm.status === "Private" && opt.value === "Private")
                              ? "border-primary/50 bg-primary/5"
                              : "border-slate-200 dark:border-slate-700"
                              }`}
                          >
                            <p className={`text-xs font-black mb-1 ${opt.color}`}>{opt.label}</p>
                            <p className="text-[10px] text-slate-400 leading-snug">{locked ? "Verify your account to publish" : opt.desc}</p>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-slate-400 leading-snug mb-5">This controls whether your project appears in the public festival directory and can be discovered by programmers.</p>
                  </div>

                  {/* Download Permissions */}
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Download Permissions</p>
                    <p className="text-xs text-slate-400 mb-3">By default, festivals that you submit to can stream your video but may not download.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
                      {[
                        { value: "request", label: "Request Permission Required", desc: "Festivals must request my permission to download my video." },
                        { value: "allow", label: "Allow Downloads", desc: "Festivals that I submit to may download my video." }
                      ].map((opt) => {
                        const isSelected = (editForm.downloadPermission || "request") === opt.value;
                        return (
                          <div
                            key={opt.value}
                            onClick={() => setEditForm(f => ({ ...f, downloadPermission: opt.value as "request" | "allow" }))}
                            className={`flex items-start gap-3 p-3.5 rounded-xl border-2 cursor-pointer hover:border-primary/40 hover:bg-primary/3 transition-all ${isSelected ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700"}`}
                          >
                            <div className="mt-0.5 shrink-0">
                              <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${isSelected ? "border-primary bg-primary" : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"}`}>
                                {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                              </div>
                            </div>
                            <div>
                              <p className="text-xs font-black text-slate-700 dark:text-slate-200">{opt.label}</p>
                              <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{opt.desc}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#0a0a0a] shrink-0">
              <div className="flex items-center gap-2">
                <button onClick={() => setEditTab(Math.max(0, editTab - 1))} disabled={editTab === 0} className="btn-ghost text-sm px-4 py-2 flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                  Prev
                </button>
                <button onClick={() => setEditTab(Math.min(editTabs.length - 1, editTab + 1))} disabled={editTab === editTabs.length - 1} className="btn-ghost text-sm px-4 py-2 flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed">
                  Next
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
                <span className="text-[10px] text-slate-400 ml-2">{editTab + 1} / {editTabs.length}</span>
                {saveEditError && <span className="text-[11px] font-semibold text-red-500 ml-3">{saveEditError}</span>}
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => setEditingProject(null)} className="btn-ghost text-sm px-5 py-2.5">
                  Cancel
                </button>
                <a
                  href={`/projects/${editForm.projectSlug || editingProject.projectSlug || editingProject.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost text-sm px-5 py-2.5 flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                  View Project
                </a>
                <button onClick={saveEdit} disabled={savingEdit} className="btn-red text-sm px-6 py-2.5 flex items-center gap-2 disabled:opacity-60">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
                  {savingEdit ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Main Panel ── */}
      <PanelHeading icon={FolderOpen} title="My Projects"
        description="Manage your projects, control visibility and listing status">
        <button
          onClick={() => onNavigate("create-project")}
          className="btn-red text-xs px-4 py-2.5 flex items-center gap-2 shrink-0"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Create New Project
        </button>
      </PanelHeading>
      <div className="glass rounded-lg p-6">
        {/* Video Storage quota */}
        {storageQuota && !storageQuota.unlimited && storageQuota.totalGB !== null && (() => {
          const usedGB = storageQuota.usedMB / 1024;
          const usagePct = Math.min(100, Math.round((usedGB / storageQuota.totalGB!) * 100));
          const tierLabel = storageQuota.tier === "premium" ? "Premium" : storageQuota.tier === "pro" ? "Pro" : "Standard";
          const remainingNote = storageQuota.remainingMB !== null && usagePct >= 70
            ? ` · ${(storageQuota.remainingMB / 1024).toFixed(2)} GB left`
            : "";
          const usageSentence = `${usagePct}% of your ${tierLabel} plan's video storage in use${remainingNote}.`;
          return (
            <div className="mb-6 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2 flex-wrap gap-1">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Video Storage</p>
                <p className="text-xs text-slate-400">
                  {usedGB.toFixed(2)} GB of {storageQuota.totalGB} GB used
                </p>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${usagePct >= 90 ? "bg-red-500" : usagePct >= 70 ? "bg-amber-500" : "bg-primary"}`}
                  style={{ width: `${usagePct}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1.5">{usageSentence}</p>
            </div>
          );
        })()}
        {storageQuota?.unlimited && (
          <div className="mb-6 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Video Storage</p>
            <p className="text-xs text-slate-400">{(storageQuota.usedMB / 1024).toFixed(2)} GB used · Unlimited on your Premium plan</p>
          </div>
        )}

        {/* Search + Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              aria-label="Search projects"
              placeholder="Search by title, type or genre..."
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 text-slate-800 dark:text-white placeholder:text-slate-400 transition-all"
            />
          </div>
          <div className="project-filters flex flex-wrap gap-2"
            onKeyDown={event => {
              if (event.key === "Escape" && isYearDropdownOpen) {
                setIsYearDropdownOpen(false);
                event.currentTarget.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus();
              }
            }}>
            {/* Year Dropdown */}
            <div className="relative shrink-0">
              <button
                aria-expanded={isYearDropdownOpen}
                onClick={() => setIsYearDropdownOpen(!isYearDropdownOpen)}
                className="text-xs font-bold px-3.5 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:border-primary/40 transition-colors whitespace-nowrap"
              >
                <span className="text-slate-400 font-medium">Year:</span>
                <span className="text-accent">{filterYear}</span>
                <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isYearDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {isYearDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setIsYearDropdownOpen(false)} />
                  <div className="absolute left-0 mt-1.5 w-28 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 shadow-lg p-1 z-40 max-h-64 overflow-y-auto no-scrollbar">
                    {allProjectYears.map(y => (
                      <button
                        key={y}
                        onClick={() => {
                          setFilterYear(y);
                          setIsYearDropdownOpen(false);
                          setCurrentPage(1);
                        }}
                        className={`w-full text-left text-xs px-3.5 py-2 rounded-md font-semibold transition-colors ${filterYear === y
                          ? "bg-primary/10 text-accent font-black"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                          }`}
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {["All", "Public", "Draft", "Private"].map(s => (
              <button
                key={s}
                aria-pressed={filterStatus === s}
                onClick={() => {
                  setFilterStatus(s);
                  setCurrentPage(1);
                }}
                className={`text-xs font-bold px-3.5 py-2 rounded-lg border transition-all whitespace-nowrap ${filterStatus === s
                  ? "bg-primary text-white border-primary shadow"
                  : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40"
                  }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Project List */}
        {loading ? <SkeletonList rows={4} /> : loadError ? (
          <div role="alert" className="text-center py-12 border border-dashed border-red-200 dark:border-red-900/40 bg-red-50/50 dark:bg-red-950/20 rounded-2xl space-y-3">
            <p className="font-bold text-red-700 dark:text-red-300">{loadError}</p>
            <button type="button" onClick={loadProjects} className="btn-ghost text-xs px-4 py-2 border">Retry</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-14">
            <div className="w-14 h-14 rounded-xl bg-primary/8 flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7 text-accent" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <p className="font-bold text-slate-700 dark:text-slate-300">No projects found</p>
            <p className="text-xs text-slate-400 mt-1 mb-5">Adjust your search or create a new project</p>
            <button onClick={() => onNavigate("create-project")} className="btn-red text-xs px-5 py-2.5">
              Create Your First Project
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {paginatedProjects.map(p => (
              <div key={p.id}>
                <div className="flex items-stretch rounded-lg bg-slate-50/60 dark:bg-slate-800/25 border border-slate-100 dark:border-slate-800/60 hover:border-primary/20 transition-all group overflow-hidden">
                  {/* Poster Thumbnail */}
                  <div className="w-22 self-stretch shrink-0 bg-slate-100 dark:bg-slate-800 border-r border-slate-100 dark:border-slate-800/60 flex items-center justify-center relative overflow-hidden">
                    {p.posterUrl ? (
                      <img src={p.posterUrl} alt={p.title} className="w-full h-full object-cover" />
                    ) : (
                      <svg className="w-5 h-5 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                      </svg>
                    )}
                  </div>

                  {/* Info & Actions Area */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3 pl-5 flex-1 min-w-0">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-slate-800 dark:text-white text-base truncate group-hover:text-accent transition-colors">{p.title}</p>
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${statusColors[p.status]}`}>
                          {p.status}
                        </span>
                        {p.visibility === "Private" && p.status !== "Private" && (
                          <span className="text-[9px] font-black px-2 py-0.5 rounded-full border bg-slate-100 dark:bg-slate-800/50 text-slate-400 border-slate-200 dark:border-slate-700">
                            Private
                          </span>
                        )}
                        {p.locked && (
                          <span
                            title={`Locked — submitted to ${(p.lockedFestivalNames ?? []).join(", ") || "a festival"}${p.lockedUntil ? `, until ${new Date(p.lockedUntil).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}` : ""}`}
                            className="flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded-full border bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                          >
                            <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" /></svg>
                            Locked
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{p.type} · {p.genre.join(", ")} · {p.year} · {p.runtime} min</p>
                      <div className="flex items-center gap-2.5 mt-1.5 flex-wrap">
                        {(() => {
                          const statsList = [
                            { value: p.submissions, label: `${p.submissions} Submission${p.submissions !== 1 ? "s" : ""}`, colorClass: "text-slate-700 dark:text-slate-300" },
                            { value: p.selections, label: `${p.selections} Selection${p.selections !== 1 ? "s" : ""}`, colorClass: "text-[#0d9488]" },
                            { value: p.finalists, label: `${p.finalists} Total finalist${p.finalists !== 1 ? "s" : ""}`, colorClass: "text-[#2563eb]" },
                            { value: p.honorableMentions, label: `${p.honorableMentions} Total honorable mention${p.honorableMentions !== 1 ? "s" : ""}`, colorClass: "text-[#db2777]" },
                            { value: p.withdrawn, label: `${p.withdrawn} Total withdrawn`, colorClass: "text-[#475569]" },
                            { value: p.notSelected, label: `${p.notSelected} Total not selected`, colorClass: "text-[#1e3a8a] dark:text-[#60a5fa]" },
                          ].filter(s => s.value > 0);

                          return (
                            <>
                              {statsList.map((stat, idx) => (
                                <Fragment key={idx}>
                                  {idx > 0 && <span className="w-px h-3.5 bg-slate-200 dark:bg-slate-700" />}
                                  <span className="text-[11px] text-slate-500">
                                    <span className={`font-bold ${stat.colorClass}`}>{stat.value}</span> {stat.label.substring(stat.label.indexOf(" ") + 1)}
                                  </span>
                                </Fragment>
                              ))}
                              {p.additionalImages.length > 0 && (
                                <>
                                  {statsList.length > 0 && <span className="w-px h-3.5 bg-slate-200 dark:bg-slate-700" />}
                                  <span className="text-[11px] text-slate-400">{p.additionalImages.length} Still{p.additionalImages.length !== 1 ? "s" : ""}</span>
                                </>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={`/projects/${p.projectSlug || p.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-[#1cac78]/50 hover:text-[#1cac78] hover:bg-[#1cac78]/5 transition-all"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        View
                      </a>
                      <button
                        onClick={() => openEdit(p)}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-primary/50 hover:text-accent hover:bg-primary/5 transition-all"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Edit
                      </button>
                      <button
                        onClick={() => !p.locked && setConfirmDeleteId(p.id)}
                        disabled={p.locked}
                        title={p.locked ? "Can't delete — this project is locked while submitted to a festival that hasn't ended yet" : "Delete project"}
                        className="p-1.5 text-slate-300 dark:text-slate-600 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-slate-300 dark:disabled:hover:text-slate-600 disabled:hover:bg-transparent"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Delete confirmation */}
                {confirmDeleteId === p.id && (
                  <div className="mt-1.5 p-4 rounded-lg border border-[#e22635]/20 bg-[#e22635]/5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#e22635]">Delete this project?</p>
                      <p className="text-xs text-slate-400 mt-0.5">This action cannot be undone. All associated data will be removed.</p>
                      {deleteError && <p className="text-xs font-bold text-[#e22635] mt-1.5">{deleteError}</p>}
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => deleteProject(p.id)} disabled={deletingId === p.id} className="text-xs font-black bg-[#e22635] text-white px-4 py-2 rounded-lg hover:bg-[#b01c28] transition-colors disabled:opacity-60">
                        {deletingId === p.id ? "Deleting…" : "Delete"}
                      </button>
                      <button onClick={() => { setConfirmDeleteId(null); setDeleteError(null); }} className="text-xs font-bold text-slate-500 border border-slate-200 dark:border-slate-700 px-4 py-2 rounded-lg hover:border-slate-400 transition-colors">
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Pagination Footer */}
        {totalItems > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
              {/* Show items label */}
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing <span className="font-bold text-slate-800 dark:text-slate-200">{startIndex + 1}</span> to{" "}
                <span className="font-bold text-slate-800 dark:text-slate-200">{endIndex}</span> of{" "}
                <span className="font-bold text-slate-800 dark:text-slate-200">{totalItems}</span> projects
              </p>

              {/* Limit selector */}
              <div className="relative shrink-0">
                <button
                  onClick={() => setIsLimitDropdownOpen(!isLimitDropdownOpen)}
                  className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:border-primary/40 transition-colors"
                >
                  <span className="text-slate-400 font-medium">Show:</span>
                  <span className="text-accent">{itemsPerPage}</span>
                  <svg className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${isLimitDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {isLimitDropdownOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setIsLimitDropdownOpen(false)}
                    />
                    <div className="absolute left-0 bottom-full mb-1.5 w-28 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg p-1 z-40">
                      {[5, 20, 50, 100].map((limit) => (
                        <button
                          key={limit}
                          onClick={() => {
                            setItemsPerPage(limit);
                            setCurrentPage(1);
                            setIsLimitDropdownOpen(false);
                          }}
                          className={`w-full text-left text-xs px-2.5 py-1.5 rounded-md font-semibold transition-colors ${itemsPerPage === limit
                            ? "bg-primary/10 text-accent font-bold"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white"
                            }`}
                        >
                          {limit} projects
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Page buttons and Add Another button */}
            <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap justify-between w-full sm:w-auto">
              <div className="flex items-center gap-1.5">
                <button
                  disabled={activePage === 1}
                  onClick={() => setCurrentPage(activePage - 1)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                  </svg>
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setCurrentPage(p)}
                    className={`min-w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition-all ${activePage === p
                      ? "bg-primary text-white shadow-md shadow-primary/15 font-black"
                      : "border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                  >
                    {p}
                  </button>
                ))}

                <button
                  disabled={activePage === totalPages}
                  onClick={() => setCurrentPage(activePage + 1)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                  </svg>
                </button>
              </div>

              <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 hidden sm:block" />

              <button
                onClick={() => onNavigate("create-project")}
                className="btn-ghost text-xs px-4 py-2 flex items-center gap-1.5 shrink-0"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Add Another Project
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


export default MyProjectsPanel;
