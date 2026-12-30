"use client";

import { Clapperboard } from "lucide-react";
import PanelHeading from "@/components/dashboard/PanelHeading";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { type SocialLink } from "@/lib/data";
import { useProjectTaxonomy } from "@/lib/useProjectTaxonomy";
import { MediaItem, NewsItem, NavSection } from "./types";
import MultiSelectField from "./MultiSelectField";
import { IMAGE_SPECS, checkImageFile, filterImageFiles, imageMaxMB, imageSpecHint } from "@/lib/image-upload";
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

// A rejected publish (or an accidental reload/navigation) used to wipe all
// 7 steps of wizard input with no way to recover it. Everything durable
// (not upload-in-progress/error state) is mirrored into localStorage here
// and restored on mount; cleared once the project is actually created.
const DRAFT_STORAGE_KEY = "boz-create-project-draft-v1";

// Maps each POST /api/v1/projects body field back to the wizard step that
// collects it, so a validation error can jump the creator straight to the
// step that needs fixing instead of leaving them stuck on "Publish".
const FIELD_TO_STEP: Record<string, number> = {
  title: 0, projectType: 0, completionYear: 0, categories: 0, genres: 0, profileRoles: 0,
  runtime: 0, country: 0, language: 0, city: 0, synopsis: 0, titleOriginal: 0,
  hasOriginalTitle: 0, showOriginalTitle: 0, synopsisOriginal: 0, hasOriginalSynopsis: 0,
  showOriginalSynopsis: 0, projectWebsite: 0, posterUrl: 0, coverPhotoUrl: 0,
  trailerUrl: 0, mainProjectUrl: 0, trailerSizeMB: 0, mainFileSizeMB: 0, socialLinks: 0,
  credits: 1,
  specs: 2,
  awards: 3,
  news: 4,
  galleryItems: 5, attachmentItems: 5,
  visibility: 6, filePrivacy: 6, filePassword: 6, downloadPermission: 6,
};

// Turns the backend's raw Zod issues into a readable per-field message
// instead of the generic "Invalid request body" the wizard used to show.
function describeValidationIssues(issues: unknown): string | null {
  if (!Array.isArray(issues) || issues.length === 0) return null;
  const parts = issues.slice(0, 5).map((issue) => {
    const path = Array.isArray(issue?.path) ? issue.path.join(".") : "";
    const message = typeof issue?.message === "string" ? issue.message : "Invalid value.";
    return path ? `${path}: ${message}` : message;
  });
  return parts.join("; ");
}

const AGREEMENT_SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "1. Ownership & Rights Declaration",
    body: [
      "The Submitter confirms that:",
      "They are the legal owner of the Project submitted.",
      "Full legal rights to all project components—such as music, footage, scripts, performances, and third-party materials.",
      "The project does not infringe any copyright, trademark, or intellectual property rights.",
      "Performer releases obtained.",
      "No defamatory or unlawful material.",
      "Corporate or institutional applicants must have the appropriate authority to enter into legal obligations or make decisions on behalf of their respective organizations.",
    ],
  },
  {
    title: "2. Submission Purpose",
    body: [
      "The Project is submitted solely for:",
      "Festival Consideration & Screening",
      "Judges Reviews & Ratings",
      "Programming evaluation",
      "Voting Audience",
      "Purchase Tickets",
    ],
  },
  {
    title: "3. Nature of Platform",
    body: [
      "The Platform operates as a submission facilitation intermediary and:",
      "Does not produce, distribute, sell, or commercially exploit Projects.",
      "Does not claim ownership of the project.",
      "Acts solely as a technology service provider.",
    ],
  },
  {
    title: "4. License Grant (Limited)",
    body: [
      "The Submitter grants the platform a non-exclusive, royalty-free, limited license to:",
      "Stream or showing the project privately for internal jury review, Online Event or Audience Choice Prospectives.",
      "Use Project stills, posters, trailer (if provided) for promotional purposes.",
      "This license does not transfer ownership.",
    ],
  },
  {
    title: "5. Screening Rights",
    body: [
      "Submission does NOT automatically guarantee:",
      "Selection or any Awarded.",
      "Public screening.",
      "Separate agreement may be required if project is selected or awarded by the festival.",
    ],
  },
  {
    title: "6. Fees & Refund Policy",
    body: [
      "Submission fees are non-refundable unless technical error occurs:",
      "Fee payment does not guarantee selection.",
      "Submission fees are service charges.",
      "Selection depends on the festival organizers.",
      "Submission fees refundable if submitter get add protection.",
    ],
  },
  {
    title: "7. Liability & Indemnification",
    body: [
      "The Submitter agrees to indemnify and hold harmless the platform from:",
      "Copyright claims & violations.",
      "Legal claims and Privacy violations.",
      "Third-party complaints.",
      "Trademark disputes.",
      "Technical online streaming issues beyond reasonable control.",
    ],
  },
  {
    title: "8. Force Majeure",
    body: [
      "Platform not responsible for delays due to:",
      "Government restrictions.",
      "Cyber attacks.",
      "Natural disasters.",
      "Payment gateway outages.",
    ],
  },
  {
    title: "9. Data Usage",
    body: [
      "Personal data collected will be processed according to our Privacy Policy and may include:",
      "Name",
      "Email",
      "Payment information",
      "Project files",
      "Country of origin",
      "Compliance under:",
      "Ministry of Electronics and Information Technology",
      "European Union (GDPR, if applicable)",
    ],
  },
  {
    title: "10. Data Security",
    body: [
      "Any Submission and transaction with data restriction policy:",
      "SSL encryption mandatory",
      "Restricted internal access",
      "No public hosting of project",
    ],
  },
  {
    title: "11. GDPR Rights (If EU Users)",
    body: [
      "EU submitters may:",
      "Request data deletion",
      "Request data access",
      "Withdraw consent",
      "Data deletion requests processed within 30 days.",
    ],
  },
  {
    title: "12. Arbitration & Amendments",
    body: [
      "Disputes may be resolved through arbitration under Indian Arbitration Act and Platform may update terms with notice on website.",
    ],
  },
  {
    title: "13. Governing Law",
    body: [
      "This Agreement shall be governed by the laws of India, and disputes shall be subject to jurisdiction of courts in Kolkata, West Bengal.",
    ],
  },
];

const AGREEMENT_CHECKS = [
  "I have read and agree to the Project Submission Agreement.",
  "I confirm I own all rights of this project.",
  "I confirm music and other details are licensed.",
  "I accept legal responsibility, Rules & Regulations, Privacy Policy and Terms & Conditions.",
];

function ProjectSubmissionAgreementModal({
  onCancel,
  onAgree,
  submitting,
}: {
  onCancel: () => void;
  onAgree: () => void;
  submitting: boolean;
}) {
  const [checks, setChecks] = useState<boolean[]>(() => AGREEMENT_CHECKS.map(() => false));
  const allChecked = checks.every(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-base font-black text-slate-900 dark:text-white">Project Submission Agreement</h2>
          <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">Please read and accept before submitting your project.</p>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5 bg-white dark:bg-slate-950">
          <p className="text-xs text-slate-600 dark:text-slate-200 leading-relaxed">
            This Project Submission Agreement (&ldquo;Agreement&rdquo;) is entered into between BoxOfficeZone, registered under the laws of India, and the submitting Project by the Creator. By submitting a project, the Submitter must agree to the following:
          </p>
          {AGREEMENT_SECTIONS.map((section) => (
            <div key={section.title} className="pb-4 border-b border-slate-100 dark:border-slate-800 last:border-b-0 last:pb-0">
              <p className="text-xs font-black text-accent dark:text-[#38bdf8] mb-1.5 uppercase tracking-wide">{section.title}</p>
              <ul className="space-y-1">
                {section.body.map((line, i) => (
                  <li key={i} className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 space-y-3 shrink-0 bg-slate-50 dark:bg-slate-900">
          {AGREEMENT_CHECKS.map((label, i) => (
            <label key={i} className="flex items-start gap-2.5 text-xs font-semibold text-slate-800 dark:text-white cursor-pointer">
              <input
                type="checkbox"
                checked={checks[i]}
                onChange={(e) => setChecks((prev) => prev.map((v, idx) => (idx === i ? e.target.checked : v)))}
                className="mt-0.5 w-3.5 h-3.5 rounded border-slate-400 dark:border-slate-500 text-accent focus:ring-primary/30 shrink-0"
              />
              {label}
            </label>
          ))}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              onClick={onCancel}
              disabled={submitting}
              className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={onAgree}
              disabled={!allChecked || submitting}
              className="px-6 py-2.5 rounded-lg text-sm font-bold btn-red text-white shadow-md transition-all disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Agree & Submit"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateProjectPanel({ onNavigate }: { onNavigate?: (section: NavSection) => void } = {}) {
  const projectTaxonomy = useProjectTaxonomy();
  const [step, setStep] = useState(0);
  const [createProjectType, setCreateProjectType] = useState("");
  const [createCompletionYear, setCreateCompletionYear] = useState("");
  const [createRuntime, setCreateRuntime] = useState("");
  const [createCountry, setCreateCountry] = useState("");
  const [createLanguage, setCreateLanguage] = useState("");
  const [createCity, setCreateCity] = useState("");
  const [createSynopsis, setCreateSynopsis] = useState("");
  const [createHasOriginalTitle, setCreateHasOriginalTitle] = useState(false);
  const [createTitleOriginal, setCreateTitleOriginal] = useState("");
  const [createShowOriginalTitle, setCreateShowOriginalTitle] = useState(true);
  const [createHasOriginalSynopsis, setCreateHasOriginalSynopsis] = useState(false);
  const [createSynopsisOriginal, setCreateSynopsisOriginal] = useState("");
  const [createShowOriginalSynopsis, setCreateShowOriginalSynopsis] = useState(true);
  const [createProjectWebsite, setCreateProjectWebsite] = useState("");
  const [createPosterUrl, setCreatePosterUrl] = useState("");
  const [createCoverPhotoUrl, setCreateCoverPhotoUrl] = useState("");
  const [posterUploadError, setPosterUploadError] = useState("");
  const [coverPhotoUploadError, setCoverPhotoUploadError] = useState("");
  const [galleryUploadError, setGalleryUploadError] = useState("");
  const [createTrailerUrl, setCreateTrailerUrl] = useState("");
  const [createMainProjectUrl, setCreateMainProjectUrl] = useState("");
  const [createTrailerSizeMB, setCreateTrailerSizeMB] = useState(0);
  const [createMainProjectSizeMB, setCreateMainProjectSizeMB] = useState(0);
  const [trailerUploading, setTrailerUploading] = useState(false);
  const [trailerUploadProgress, setTrailerUploadProgress] = useState(0);
  const [trailerUploadError, setTrailerUploadError] = useState("");
  const [trailerProcessing, setTrailerProcessing] = useState(false);
  const [mainVideoUploading, setMainVideoUploading] = useState(false);
  const [mainVideoUploadProgress, setMainVideoUploadProgress] = useState(0);
  const [mainVideoUploadError, setMainVideoUploadError] = useState("");
  const [mainVideoProcessing, setMainVideoProcessing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [showAgreement, setShowAgreement] = useState(false);
  const [createCategories, setCreateCategories] = useState<string[]>([]);
  const [createCategoryOther, setCreateCategoryOther] = useState("");
  const [createGenres, setCreateGenres] = useState<string[]>([]);
  const [createGenreOther, setCreateGenreOther] = useState("");
  const [createSocialLinks, setCreateSocialLinks] = useState<SocialLink[]>([]);
  const [createCredits, setCreateCredits] = useState<{ role: string; name: string }[]>([
    { role: "Director", name: "" },
    { role: "Producer", name: "" },
    { role: "Writer", name: "" },
    { role: "Lead Actor / Actress", name: "" },
  ]);
  const [profileRoles, setProfileRoles] = useState<string[]>([]);
  const [createFilePrivacy, setCreateFilePrivacy] = useState<"public" | "private" | "festival" | "password">("public");
  const [createFilePassword, setCreateFilePassword] = useState("");
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [createVisibility, setCreateVisibility] = useState<"public" | "private" | "draft" | "festival">("public");
  const [isVerified, setIsVerified] = useState(true);
  const [canUsePasswordProtection, setCanUsePasswordProtection] = useState(false);

  useEffect(() => {
    fetch("/api/v1/creator/profile")
      .then((res) => res.json())
      .then((json) => {
        const verified = !!json?.data?.isVerified;
        setIsVerified(verified);
        if (!verified) setCreateVisibility((v) => (v === "public" || v === "festival" ? "draft" : v));
      })
      .catch(() => {});
    fetch("/api/v1/creator/membership")
      .then((res) => res.json())
      .then((json) => setCanUsePasswordProtection(json?.data?.membership === "Pro" || json?.data?.membership === "Premium"))
      .catch(() => {});
  }, []);
  const [createProjectSlug, setCreateProjectSlug] = useState("");
  const [createDownloadPermission, setCreateDownloadPermission] = useState<"request" | "allow">("request");
  const [createTitle, setCreateTitle] = useState("");
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);

  const [draggedCreditIndex, setDraggedCreditIndex] = useState<number | null>(null);
  const [isCreditDragEnabled, setIsCreditDragEnabled] = useState(false);

  const handleCreditDrop = (targetIndex: number) => {
    if (draggedCreditIndex === null || draggedCreditIndex === targetIndex) return;
    const updated = [...createCredits];
    const [draggedItem] = updated.splice(draggedCreditIndex, 1);
    updated.splice(targetIndex, 0, draggedItem);
    setCreateCredits(updated);
    setDraggedCreditIndex(null);
  };

  const [createAwards, setCreateAwards] = useState<{
    festival: string;
    year: string;
    category: string;
    type: string;
    country?: string;
    place?: string;
    date?: string;
  }[]>([
    { festival: "", year: "", category: "", type: "Winner", country: "", place: "", date: "" }
  ]);

  const [draggedAwardIndex, setDraggedAwardIndex] = useState<number | null>(null);
  const [isAwardDragEnabled, setIsAwardDragEnabled] = useState(false);

  const handleAwardDrop = (targetIndex: number) => {
    if (draggedAwardIndex === null || draggedAwardIndex === targetIndex) return;
    const updated = [...createAwards];
    const [draggedItem] = updated.splice(draggedAwardIndex, 1);
    updated.splice(targetIndex, 0, draggedItem);
    setCreateAwards(updated);
    setDraggedAwardIndex(null);
  };

  const [createSpecs, setCreateSpecs] = useState<{ key: string; value: string }[]>([
    { key: "Aspect Ratio", value: "" },
    { key: "Frame Rate", value: "" },
    { key: "Sound Format", value: "" },
    { key: "Language", value: "" },
    { key: "Subtitles Available", value: "" },
    { key: "Color / B&W", value: "" },
  ]);

  const [draggedSpecIndex, setDraggedSpecIndex] = useState<number | null>(null);
  const [isSpecDragEnabled, setIsSpecDragEnabled] = useState(false);

  const handleSpecDrop = (targetIndex: number) => {
    if (draggedSpecIndex === null || draggedSpecIndex === targetIndex) return;
    const updated = [...createSpecs];
    const [draggedItem] = updated.splice(draggedSpecIndex, 1);
    updated.splice(targetIndex, 0, draggedItem);
    setCreateSpecs(updated);
    setDraggedSpecIndex(null);
  };

  // ── Media step state ──────────────────────────────────────────────────────
  const [galleryItems, setGalleryItems] = useState<MediaItem[]>([]);
  const [galleryLinkInput, setGalleryLinkInput] = useState('');
  const [attachmentItems, setAttachmentItems] = useState<MediaItem[]>([]);
  const [attachmentLinkInput, setAttachmentLinkInput] = useState('');
  const [attachmentSectionLabel, setAttachmentSectionLabel] = useState("Files & Attachments");
  const [draggedGalleryIndex, setDraggedGalleryIndex] = useState<number | null>(null);
  const [draggedAttachmentIndex, setDraggedAttachmentIndex] = useState<number | null>(null);

  // ── News step state ──
  const [newsItems, setNewsItems] = useState<NewsItem[]>([
    { id: 1, newsName: "", publisherName: "", thumbnailUrl: "", newsUrl: "" }
  ]);
  const [draggedNewsIndex, setDraggedNewsIndex] = useState<number | null>(null);

  const addNewsItem = () => {
    setNewsItems(prev => [...prev, { id: Date.now(), newsName: '', publisherName: '', thumbnailUrl: '', newsUrl: '' }]);
  };

  const removeNewsItem = (id: number) => {
    setNewsItems(prev => prev.filter(a => a.id !== id));
  };

  const updateNewsItem = (id: number, key: keyof NewsItem, val: string) => {
    setNewsItems(prev => prev.map(a => a.id === id ? { ...a, [key]: val } : a));
  };

  const handleNewsDrop = (targetIndex: number) => {
    if (draggedNewsIndex === null || draggedNewsIndex === targetIndex) return;
    const updated = [...newsItems];
    const [moved] = updated.splice(draggedNewsIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setNewsItems(updated);
    setDraggedNewsIndex(null);
  };

  const addGalleryLink = () => {
    const url = galleryLinkInput.trim();
    if (!url) return;
    setGalleryItems(prev => [...prev, { id: Date.now(), type: 'link', url, name: url }]);
    setGalleryLinkInput('');
  };

  const addGalleryFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const { ok: okFiles, error } = filterImageFiles(files, IMAGE_SPECS.gallery);
    setGalleryUploadError(error ?? '');
    e.target.value = '';
    const items: MediaItem[] = await Promise.all(okFiles.map(async f => ({ id: Date.now() + Math.random(), type: 'file' as const, url: await readFileAsDataUrl(f), name: f.name })));
    setGalleryItems(prev => [...prev, ...items]);
  };

  const removeGalleryItem = (id: number) => setGalleryItems(prev => prev.filter(i => i.id !== id));

  const handleGalleryDrop = (targetIndex: number) => {
    if (draggedGalleryIndex === null || draggedGalleryIndex === targetIndex) return;
    const updated = [...galleryItems];
    const [moved] = updated.splice(draggedGalleryIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setGalleryItems(updated);
    setDraggedGalleryIndex(null);
  };

  const addAttachmentLink = () => {
    const url = attachmentLinkInput.trim();
    if (!url) return;
    setAttachmentItems(prev => [...prev, { id: Date.now(), type: 'link', url, name: url, title: url }]);
    setAttachmentLinkInput('');
  };

  const addAttachmentFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const items: MediaItem[] = await Promise.all(files.map(async f => ({ id: Date.now() + Math.random(), type: 'file' as const, url: await readFileAsDataUrl(f), name: f.name, title: f.name })));
    setAttachmentItems(prev => [...prev, ...items]);
  };

  const removeAttachmentItem = (id: number) => setAttachmentItems(prev => prev.filter(i => i.id !== id));

  const MAX_VIDEO_UPLOAD_MB = 2048;
  const MAX_IMAGE_UPLOAD_MB = imageMaxMB();

  // True once a file has actually been uploaded — a Bunny link (video) or a
  // locally-stored path (image). Pasted external links don't count.
  const isUploadedMedia = (url: string) => isBunnyUrl(url) || !!projectImageId(url) || url.startsWith("/uploads/");

  // Best-effort — removes an already-uploaded file so replacing/clearing a
  // field doesn't leave an orphan behind.
  const deleteUploadedVideo = (url: string) => {
    if (!isUploadedMedia(url)) return;
    fetch("/api/v1/creator/video-upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ link: url }),
    }).catch(() => {});
  };

  // Shared by the trailer and main-project file inputs — reads the file
  // (video or image), uploads it, and drops the resulting link straight into
  // the same field a pasted URL would go into. Videos go to Bunny; images
  // (png/jpg/jpeg/webp/…) are stored locally and shown as a still on the
  // project page.
  const uploadVideoFile = (
    file: File,
    currentUrl: string,
    setUrl: (url: string) => void,
    setUploading: (v: boolean) => void,
    setProgress: (pct: number) => void,
    setError: (msg: string) => void,
    setSizeMB?: (mb: number) => void,
    setProcessing?: (v: boolean) => void,
  ) => {
    setError("");
    const isImage = file.type.startsWith("image/");
    const maxMB = isImage ? MAX_IMAGE_UPLOAD_MB : MAX_VIDEO_UPLOAD_MB;
    if (file.size > maxMB * 1024 * 1024) {
      setError(
        isImage
          ? `Image must be under ${maxMB}MB.`
          : `Video must be under ${maxMB}MB. For larger files, paste a link above instead.`,
      );
      return;
    }
    if (currentUrl) deleteUploadedVideo(currentUrl);
    setUploading(true);
    setProgress(0);
    uploadMediaFile("/api/v1/creator/video-upload", file, setProgress)
      .then(({ link, sizeMB }) => {
        setUrl(link);
        setSizeMB?.(sizeMB ?? 0);
        // The upload completing only means the bytes arrived — Bunny still
        // needs time to encode before the video is actually playable.
        // Without this, the field looked "done" the instant the upload
        // finished, but the saved link wouldn't play for a while yet.
        if (!isImage && setProcessing) {
          setProcessing(true);
          pollVideoProcessing(link, {
            onReady: () => setProcessing(false),
            onFailed: () => {
              setProcessing(false);
              setError("We couldn't process that video. Please try a different file.");
            },
            onTimeout: () => setProcessing(false),
          });
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't upload that video. Please try again."))
      .finally(() => {
        setUploading(false);
        setProgress(0);
      });
  };

  const handleAttachmentDrop = (targetIndex: number) => {
    if (draggedAttachmentIndex === null || draggedAttachmentIndex === targetIndex) return;
    const updated = [...attachmentItems];
    const [moved] = updated.splice(draggedAttachmentIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setAttachmentItems(updated);
    setDraggedAttachmentIndex(null);
  };

  const [draftRestored, setDraftRestored] = useState(false);
  const hasHydratedDraft = useRef(false);

  // Restore an autosaved draft (if any) on mount, before the autosave effect
  // below starts writing — otherwise the effect's first run would overwrite
  // the saved draft with the wizard's blank initial state.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring an autosaved draft on mount, not a render-loop update
        if (d.createTitle) setCreateTitle(d.createTitle);
        if (d.createProjectType) setCreateProjectType(d.createProjectType);
        if (d.createCompletionYear) setCreateCompletionYear(d.createCompletionYear);
        if (d.createRuntime) setCreateRuntime(d.createRuntime);
        if (d.createCountry) setCreateCountry(d.createCountry);
        if (d.createLanguage) setCreateLanguage(d.createLanguage);
        if (d.createCity) setCreateCity(d.createCity);
        if (d.createSynopsis) setCreateSynopsis(d.createSynopsis);
        if (d.createHasOriginalTitle) setCreateHasOriginalTitle(d.createHasOriginalTitle);
        if (d.createTitleOriginal) setCreateTitleOriginal(d.createTitleOriginal);
        if (d.createShowOriginalTitle !== undefined) setCreateShowOriginalTitle(d.createShowOriginalTitle);
        if (d.createHasOriginalSynopsis) setCreateHasOriginalSynopsis(d.createHasOriginalSynopsis);
        if (d.createSynopsisOriginal) setCreateSynopsisOriginal(d.createSynopsisOriginal);
        if (d.createShowOriginalSynopsis !== undefined) setCreateShowOriginalSynopsis(d.createShowOriginalSynopsis);
        if (d.createProjectWebsite) setCreateProjectWebsite(d.createProjectWebsite);
        if (d.createPosterUrl) setCreatePosterUrl(d.createPosterUrl);
        if (d.createCoverPhotoUrl) setCreateCoverPhotoUrl(d.createCoverPhotoUrl);
        if (d.createTrailerUrl) setCreateTrailerUrl(d.createTrailerUrl);
        if (d.createMainProjectUrl) setCreateMainProjectUrl(d.createMainProjectUrl);
        if (d.createTrailerSizeMB) setCreateTrailerSizeMB(d.createTrailerSizeMB);
        if (d.createMainProjectSizeMB) setCreateMainProjectSizeMB(d.createMainProjectSizeMB);
        if (d.createCategories) setCreateCategories(d.createCategories);
        if (d.createCategoryOther) setCreateCategoryOther(d.createCategoryOther);
        if (d.createGenres) setCreateGenres(d.createGenres);
        if (d.createGenreOther) setCreateGenreOther(d.createGenreOther);
        if (d.createSocialLinks) setCreateSocialLinks(d.createSocialLinks);
        if (d.createCredits) setCreateCredits(d.createCredits);
        if (d.profileRoles) setProfileRoles(d.profileRoles);
        if (d.createFilePrivacy) setCreateFilePrivacy(d.createFilePrivacy);
        if ("createFilePassword" in d) {
          delete d.createFilePassword;
          localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(d));
        }
        if (d.createVisibility) setCreateVisibility(d.createVisibility);
        if (d.createProjectSlug) setCreateProjectSlug(d.createProjectSlug);
        if (d.isSlugManuallyEdited) setIsSlugManuallyEdited(d.isSlugManuallyEdited);
        if (d.createDownloadPermission) setCreateDownloadPermission(d.createDownloadPermission);
        if (d.createAwards) setCreateAwards(d.createAwards);
        if (d.createSpecs) setCreateSpecs(d.createSpecs);
        if (d.galleryItems) setGalleryItems(d.galleryItems);
        if (d.attachmentItems) setAttachmentItems(d.attachmentItems);
        if (d.attachmentSectionLabel) setAttachmentSectionLabel(d.attachmentSectionLabel);
        if (d.newsItems) setNewsItems(d.newsItems);
        if (typeof d.step === "number") setStep(d.step);
        setDraftRestored(true);
      }
    } catch {
      // Corrupt/unavailable localStorage — proceed with a blank wizard.
    } finally {
      hasHydratedDraft.current = true;
    }
  }, []);

  // Autosave: mirrors every durable field into localStorage (debounced) so a
  // failed publish, an accidental reload, or navigating away never costs the
  // creator their progress. Deliberately excludes transient upload/error
  // state, which wouldn't make sense to resume anyway.
  useEffect(() => {
    if (!hasHydratedDraft.current) return; // don't clobber the draft before it's restored
    const handle = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({
          step, createTitle, createProjectType, createCompletionYear, createRuntime, createCountry,
          createLanguage, createCity, createSynopsis, createHasOriginalTitle, createTitleOriginal,
          createShowOriginalTitle, createHasOriginalSynopsis, createSynopsisOriginal, createShowOriginalSynopsis,
          createProjectWebsite, createPosterUrl, createCoverPhotoUrl, createTrailerUrl, createMainProjectUrl,
          createTrailerSizeMB, createMainProjectSizeMB, createCategories, createCategoryOther, createGenres,
          createGenreOther, createSocialLinks, createCredits, profileRoles, createFilePrivacy,
          createVisibility, createProjectSlug, isSlugManuallyEdited, createDownloadPermission, createAwards,
          createSpecs, galleryItems, attachmentItems, attachmentSectionLabel, newsItems,
        }));
      } catch {
        // Best-effort — quota exceeded or storage disabled shouldn't break the wizard.
      }
    }, 400);
    return () => clearTimeout(handle);
  }, [
    step, createTitle, createProjectType, createCompletionYear, createRuntime, createCountry,
    createLanguage, createCity, createSynopsis, createHasOriginalTitle, createTitleOriginal,
    createShowOriginalTitle, createHasOriginalSynopsis, createSynopsisOriginal, createShowOriginalSynopsis,
    createProjectWebsite, createPosterUrl, createCoverPhotoUrl, createTrailerUrl, createMainProjectUrl,
    createTrailerSizeMB, createMainProjectSizeMB, createCategories, createCategoryOther, createGenres,
    createGenreOther, createSocialLinks, createCredits, profileRoles, createFilePrivacy,
    createVisibility, createProjectSlug, isSlugManuallyEdited, createDownloadPermission, createAwards,
    createSpecs, galleryItems, attachmentItems, attachmentSectionLabel, newsItems,
  ]);

  const discardDraft = () => {
    try { localStorage.removeItem(DRAFT_STORAGE_KEY); } catch {}
    window.location.reload();
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: createTitle,
          projectType: createProjectType,
          completionYear: createCompletionYear,
          categories: createCategories,
          genres: createGenres,
          profileRoles,
          runtime: createRuntime,
          country: createCountry,
          language: createLanguage,
          city: createCity,
          synopsis: createSynopsis,
          titleOriginal: createHasOriginalTitle ? createTitleOriginal : "",
          hasOriginalTitle: createHasOriginalTitle,
          showOriginalTitle: createShowOriginalTitle,
          synopsisOriginal: createHasOriginalSynopsis ? createSynopsisOriginal : "",
          hasOriginalSynopsis: createHasOriginalSynopsis,
          showOriginalSynopsis: createShowOriginalSynopsis,
          projectWebsite: createProjectWebsite,
          posterUrl: createPosterUrl,
          coverPhotoUrl: createCoverPhotoUrl,
          trailerUrl: createTrailerUrl,
          mainProjectUrl: createMainProjectUrl,
          trailerSizeMB: createTrailerSizeMB || undefined,
          mainFileSizeMB: createMainProjectSizeMB || undefined,
          socialLinks: createSocialLinks.filter(s => s.url.trim()),
          credits: createCredits.filter(c => c.name.trim()),
          specs: createSpecs.filter(s => s.value.trim()).map(s => ({ key: s.key, value: s.value })),
          awards: createAwards.filter(a => a.festival.trim()),
          news: newsItems.filter(a => a.newsName.trim()).map(({ id, ...rest }) => rest),
          galleryItems: galleryItems.filter(g => g.url.trim()).map(({ id, ...rest }) => rest),
          attachmentItems: attachmentItems.filter(a => a.url.trim()).map(({ id, ...rest }) => rest),
          visibility: createVisibility,
          filePrivacy: createFilePrivacy,
          filePassword: createFilePassword,
          downloadPermission: createDownloadPermission,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        try { localStorage.removeItem(DRAFT_STORAGE_KEY); } catch {}
        setSubmitSuccess(true);
        setShowAgreement(false);
      } else {
        // Surface which field actually failed instead of the generic
        // "Invalid request body", and jump back to the step that owns it.
        const detailed = describeValidationIssues(json.error?.details);
        setSubmitError(detailed ?? json.error?.message ?? "Failed to create project.");
        const firstIssuePath = Array.isArray(json.error?.details) ? json.error.details[0]?.path?.[0] : undefined;
        const targetStep = typeof firstIssuePath === "string" ? FIELD_TO_STEP[firstIssuePath] : undefined;
        if (targetStep !== undefined) setStep(targetStep);
        setShowAgreement(false);
      }
    } catch {
      setSubmitError("Failed to create project. Your progress is saved — please try again.");
      setShowAgreement(false);
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    "Project Details",
    "Credits",
    "Specifications",
    "Awards / Selections",
    "News",
    "Media Upload",
    "Publish",
  ];

  const stepIcons = [
    <svg key="0" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>,
    <svg key="1" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
    <svg key="2" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>,
    <svg key="3" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>,
    <svg key="4" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" /></svg>,
    <svg key="5" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>,
    <svg key="6" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>,
  ];

  const isStepComplete = (i: number) => {
    switch (i) {
      case 0:
        return !!createTitle.trim() && !!createProjectType && !!createSynopsis.trim() && createCategories.length > 0
          && !!createRuntime.trim() && !!createLanguage.trim() && !!createCity.trim();
      case 1:
        return createCredits.some(c => c.name.trim());
      case 2:
        return createSpecs.some(s => s.value.trim());
      case 3:
        return true;
      case 4:
        return true;
      case 5:
        return galleryItems.length > 0;
      case 6:
        return !!createTitle.trim() && !!createSynopsis.trim() && galleryItems.length > 0;
      default:
        return false;
    }
  };

  const completedStepsCount = steps.filter((_, i) => isStepComplete(i)).length;
  const projectCompletionPercent = Math.round((completedStepsCount / steps.length) * 100);
  const isProjectComplete = projectCompletionPercent === 100;

  const handleSubmitClick = () => {
    setSubmitError(null);
    if (!isProjectComplete) {
      const firstIncomplete = steps.findIndex((_, i) => !isStepComplete(i));
      setStep(firstIncomplete === -1 ? 0 : firstIncomplete);
      return;
    }
    setShowAgreement(true);
  };

  if (submitSuccess) {
    return (
      <div className="glass rounded-lg p-10 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
          <svg className="w-7 h-7 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Project created</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Your project has been saved. Manage it any time from My Projects.</p>
        <button onClick={() => onNavigate?.("my-projects")} className="btn-red text-sm px-5 py-2.5">
          Go to My Projects
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PanelHeading icon={Clapperboard} title="Create a New Project"
        description="Complete each step to build and publish your project entry." />
      <div className="glass rounded-lg p-6">
        {draftRestored && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 px-4 py-2.5 mb-6">
            <p className="text-xs font-bold text-accent">Restored your unsaved draft from earlier.</p>
            <button type="button" onClick={discardDraft} className="text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 shrink-0">
              Discard &amp; start fresh
            </button>
          </div>
        )}

        {/* Project Completion */}
        <div className={`rounded-xl border p-3 mb-6 transition-all ${isProjectComplete
          ? "border-[#1cac78]/25 bg-[#1cac78]/5"
          : "border-amber-400/25 bg-amber-400/5"
          }`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${isProjectComplete ? "bg-[#1cac78]/15 text-[#1cac78]" : "bg-amber-400/15 text-amber-500"}`}>
              {isProjectComplete ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-black ${isProjectComplete ? "text-[#1cac78]" : "text-amber-600 dark:text-amber-400"}`}>
                  {isProjectComplete ? "Project Ready to Publish!" : "Complete your project details to get published"}
                </p>
                <span className={`text-[10px] font-black shrink-0 ${isProjectComplete ? "text-[#1cac78]" : "text-amber-500"}`}>
                  {completedStepsCount} of {steps.length}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden mt-1.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${projectCompletionPercent}%` }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className={`h-full rounded-full ${isProjectComplete ? "bg-[#1cac78]" : "bg-gradient-to-r from-amber-400 to-primary"}`}
                />
              </div>
            </div>
          </div>
          {!isProjectComplete && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {steps.map((s, i) => !isStepComplete(i) && (
                <button
                  key={s}
                  onClick={() => setStep(i)}
                  className="text-[10px] font-bold px-2 py-1 rounded-md border border-amber-400/30 text-amber-600 dark:text-amber-400 bg-white/60 dark:bg-slate-900/40 hover:bg-amber-400/10 transition-all"
                >
                  + {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Step Progress */}
        <div className="flex flex-wrap gap-1.5 mb-8 pb-1">
          {steps.map((s, i) => (
            <button
              key={s}
              onClick={() => setStep(i)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap border transition-all flex-shrink-0 ${step === i ? "bg-primary text-white border-primary shadow" : i < step ? "border-[#1cac78]/40 text-[#1cac78] bg-[#1cac78]/6" : "border-slate-200 dark:border-slate-700 text-slate-500"}`}
            >
              {i < step ? (
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
              ) : (
                <span className={`w-4 h-4 text-[10px] font-black rounded flex items-center justify-center ${step === i ? "bg-white/20" : "bg-slate-200 dark:bg-slate-700 text-slate-500"}`}>{i + 1}</span>
              )}
              {s}
            </button>
          ))}
        </div>

        {/* Step Icon header */}
        <div className="flex items-center gap-3 mb-6 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-accent">
            {stepIcons[step]}
          </div>
          <div>
            <p className="font-bold text-slate-900 dark:text-white">{steps[step]}</p>
            <p className="text-xs text-slate-400">Step {step + 1} of {steps.length}</p>
          </div>
        </div>

        {/* Form Fields by Step */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.22 }}
          >
            {step === 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Project Title - full width */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project Title (In English)</label>
                  <input
                    type="text"
                    placeholder="e.g. Echoes of Silence"
                    value={createTitle}
                    onChange={(e) => {
                      const titleVal = e.target.value;
                      setCreateTitle(titleVal);
                      if (!isSlugManuallyEdited) {
                        setCreateProjectSlug(titleVal.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""));
                      }
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                  />

                  <label className="flex items-center gap-2 mt-2.5 cursor-pointer select-none w-fit">
                    <input
                      type="checkbox"
                      checked={createHasOriginalTitle}
                      onChange={(e) => setCreateHasOriginalTitle(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-accent focus:ring-primary/30"
                    />
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">This project has a non-English title</span>
                  </label>

                  {createHasOriginalTitle && (
                    <div className="mt-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Original Title</label>
                        <input
                          type="text"
                          placeholder="e.g. Le Silence des Échos"
                          value={createTitleOriginal}
                          onChange={(e) => setCreateTitleOriginal(e.target.value)}
                          className="w-full bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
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
                            checked={createShowOriginalTitle}
                            onChange={(e) => setCreateShowOriginalTitle(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-10 h-5.5 bg-slate-200 dark:bg-slate-700 peer-checked:bg-primary rounded-full transition-all peer-focus:ring-2 peer-focus:ring-primary/20" />
                          <div className="absolute left-0.5 top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-all peer-checked:translate-x-4.5" />
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* Project Type */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project Type</label>
                  <select value={createProjectType} onChange={(e) => {
                    const type = e.target.value;
                    setCreateProjectType(type);
                    // Categories / genres belong to the project type: keep only the picks that also exist under the new one.
                    const cats = projectTaxonomy.categoriesFor(type);
                    const gens = projectTaxonomy.genresFor(type);
                    setCreateCategories(c => c.filter(x => x === "Other" || cats.includes(x)));
                    setCreateGenres(g => g.filter(x => x === "Other" || gens.includes(x)));
                  }} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all">
                    <option value="" disabled>Select project type...</option>
                    {projectTaxonomy.projectTypes.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                {/* Release Year */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Completion Year</label>
                  <input type="number" placeholder="2026" value={createCompletionYear} onChange={(e) => setCreateCompletionYear(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all" />
                </div>

                {/* Project Category - multi-select */}
                <div className="md:col-span-2">
                  <MultiSelectField
                    label="Project Category"
                    options={createProjectType ? projectTaxonomy.categoriesFor(createProjectType) : []}
                    selected={createCategories}
                    onChange={setCreateCategories}
                    otherValue={createCategoryOther}
                    onOtherChange={setCreateCategoryOther}
                    placeholder={createProjectType ? "Add categories..." : "Select a project type first..."}
                  />
                </div>

                {/* Genre - multi-select */}
                <div className="md:col-span-2">
                  <MultiSelectField
                    label="Project Genres"
                    options={createProjectType ? projectTaxonomy.genresFor(createProjectType) : []}
                    selected={createGenres}
                    onChange={setCreateGenres}
                    otherValue={createGenreOther}
                    onOtherChange={setCreateGenreOther}
                    placeholder={createProjectType ? "Add genres..." : "Select a project type first..."}
                  />
                </div>

                {/* Runtime */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project Runtime (minutes)</label>
                  <input type="number" placeholder="e.g. 18" value={createRuntime} onChange={(e) => setCreateRuntime(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all" />
                </div>

                {/* Production Country */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Origin Country</label>
                  <input type="text" placeholder="eg. United States" value={createCountry} onChange={(e) => setCreateCountry(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all" />
                </div>

                {/* Language */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project Language</label>
                  <input type="text" placeholder="e.g. English" value={createLanguage} onChange={(e) => setCreateLanguage(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all" />
                </div>

                {/* City */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Origin City</label>
                  <input type="text" placeholder="e.g. New York" value={createCity} onChange={(e) => setCreateCity(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all" />
                </div>

                {/* Short Synopsis */}
                <div className="md:col-span-2 pt-2">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project Short Synopsis</label>
                  <textarea rows={3} placeholder="Brief 1-2 sentence description of your project..." value={createSynopsis} onChange={(e) => setCreateSynopsis(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all resize-none" />

                  <label className="flex items-center gap-2 mt-2.5 cursor-pointer select-none w-fit">
                    <input
                      type="checkbox"
                      checked={createHasOriginalSynopsis}
                      onChange={(e) => setCreateHasOriginalSynopsis(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-accent focus:ring-primary/30"
                    />
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">This project has a synopsis in its original language</span>
                  </label>

                  {createHasOriginalSynopsis && (
                    <div className="mt-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Original Language Synopsis</label>
                        <textarea
                          rows={3}
                          placeholder="Brief description of your project in its original language..."
                          value={createSynopsisOriginal}
                          onChange={(e) => setCreateSynopsisOriginal(e.target.value)}
                          className="w-full bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all resize-none"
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
                            checked={createShowOriginalSynopsis}
                            onChange={(e) => setCreateShowOriginalSynopsis(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-10 h-5.5 bg-slate-200 dark:bg-slate-700 peer-checked:bg-primary rounded-full transition-all peer-focus:ring-2 peer-focus:ring-primary/20" />
                          <div className="absolute left-0.5 top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-all peer-checked:translate-x-4.5" />
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                {/* Project Website */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project Website <span className="font-normal text-slate-400">(Optional)</span></label>
                  <input type="url" placeholder="https://yourproject.com" value={createProjectWebsite} onChange={(e) => setCreateProjectWebsite(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all" />
                </div>

                {/* Social Links */}
                <div className="md:col-span-2 pt-2 mt-2">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-xs font-bold tracking-wider text-slate-800 dark:text-slate-200">Social URLs</h3>
                      <p className="text-[11px] text-slate-400">Add up to 10 social media links for this project (Optional)</p>
                    </div>
                    {createSocialLinks.length < 10 && (
                      <button
                        type="button"
                        onClick={() => setCreateSocialLinks(prev => [...prev, { platform: "Instagram", url: "" }])}
                        className="text-xs font-bold text-accent hover:text-accent/80 flex items-center gap-1 transition-all"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                        Add Link
                      </button>
                    )}
                  </div>

                  {createSocialLinks.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No social links added yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {createSocialLinks.map((link, idx) => (
                        <div key={idx} className="flex gap-3 items-center">
                          <div className="w-1/3 min-w-[120px]">
                            <select
                              value={link.platform}
                              onChange={(e) => {
                                const updated = [...createSocialLinks];
                                updated[idx] = { ...updated[idx], platform: e.target.value as SocialLink["platform"] };
                                setCreateSocialLinks(updated);
                              }}
                              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary"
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
                                const updated = [...createSocialLinks];
                                updated[idx] = { ...updated[idx], url: e.target.value };
                                setCreateSocialLinks(updated);
                              }}
                              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setCreateSocialLinks(prev => prev.filter((_, i) => i !== idx))}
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

                {/* Files & Attachments */}
                <div className="md:col-span-2 pt-5 mt-2">
                  <div className="mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <input
                      type="text"
                      value={attachmentSectionLabel}
                      onChange={e => setAttachmentSectionLabel(e.target.value)}
                      className="bg-transparent text-[10px] font-black text-slate-400 uppercase tracking-widest focus:outline-none border-b border-transparent hover:border-slate-300 dark:hover:border-slate-600 focus:border-primary transition-all w-full"
                    />
                    <p className="text-[10px] text-slate-500 mt-0.5 normal-case font-normal">(PR, Blogs, News, etc)</p>
                  </div>

                  {/* Add via link */}
                  <div className="flex gap-2 mb-3">
                    <div className="relative flex-1">
                      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                      <input
                        type="url"
                        value={attachmentLinkInput}
                        onChange={e => setAttachmentLinkInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && addAttachmentLink()}
                        placeholder="Paste file/document URL and press Enter or Add"
                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <button type="button" onClick={addAttachmentLink} className="px-4 py-2.5 text-xs font-bold rounded-lg bg-primary/10 text-accent hover:bg-primary/20 border border-primary/20 transition-all shrink-0">Add Link</button>
                  </div>

                  {/* Items list */}
                  {attachmentItems.length > 0 && (
                    <div className="space-y-2 mb-3">
                      {attachmentItems.map((item, idx) => (
                        <div
                          key={item.id}
                          draggable
                          onDragStart={() => setDraggedAttachmentIndex(idx)}
                          onDragOver={e => e.preventDefault()}
                          onDrop={() => handleAttachmentDrop(idx)}
                          onDragEnd={() => setDraggedAttachmentIndex(null)}
                          className={`flex items-center gap-3 p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-800/40 transition-all ${draggedAttachmentIndex === idx ? 'opacity-40 border-dashed border-primary' : 'border-slate-200 dark:border-slate-700'}`}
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
                                const updated = [...attachmentItems];
                                updated[idx] = { ...updated[idx], title: e.target.value };
                                setAttachmentItems(updated);
                              }}
                              placeholder="Set file title..."
                              className="w-full bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-600 focus:border-primary focus:outline-none text-xs font-semibold text-slate-800 dark:text-white pb-0.5 transition-all"
                            />
                            <p className="text-[10px] text-slate-400 truncate mt-0.5">{item.name} · {item.type === 'link' ? 'External link' : 'Uploaded file'}</p>
                          </div>
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded-full shrink-0 ${item.type === 'link' ? 'bg-primary/10 text-accent' : 'bg-amber-500/10 text-amber-500'}`}>
                            {item.type === 'link' ? 'LINK' : 'FILE'}
                          </span>
                          <button type="button" onClick={() => removeAttachmentItem(item.id)} className="p-1.5 text-slate-300 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all shrink-0">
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
                      <p className="text-[10px] text-slate-400 mt-0.5">PDF, DOC, ZIP — Max 100MB per file</p>
                    </div>
                    <input type="file" multiple className="hidden" onChange={addAttachmentFiles} />
                  </label>
                </div>

              </div>
            )}
            {step === 1 && (
              <div className="space-y-4">
                <p className="text-xs text-slate-400">Add the key creative team members for your project.</p>
                {createCredits.map((credit, i) => (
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
                    {createCredits.length > 1 && (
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
                        onChange={(e) => {
                          const updated = [...createCredits];
                          updated[i] = { ...updated[i], role: e.target.value };
                          setCreateCredits(updated);
                        }}
                        placeholder="e.g. Director"
                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Full Name</label>
                      <input
                        type="text"
                        value={credit.name}
                        onChange={(e) => {
                          const updated = [...createCredits];
                          updated[i] = { ...updated[i], name: e.target.value };
                          setCreateCredits(updated);
                        }}
                        placeholder={`Enter ${credit.role || "name"}`}
                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                      />
                    </div>
                    {createCredits.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setCreateCredits(prev => prev.filter((_, idx) => idx !== i))}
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
                  onClick={() => setCreateCredits(prev => [...prev, { role: "", name: "" }])}
                  className="btn-ghost text-xs px-4 py-2 flex items-center gap-1.5 mt-1"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  Add Credit
                </button>

                {/* Profile designation */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Show this project in my profile as
                  </label>
                  <p className="text-[11px] text-slate-400 mb-3">Your project will appear under this role on your public profile (e.g. &quot;As Director&quot;).</p>
                  <div className="flex flex-wrap gap-2">
                    {[...new Set(createCredits.map(c => c.role).filter(Boolean))].map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setProfileRoles(prev => prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role])}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${profileRoles.includes(role)
                          ? "bg-primary border-primary text-white"
                          : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary hover:text-accent"
                          }`}
                      >
                        As {role}
                      </button>
                    ))}
                    {createCredits.every(c => !c.role) && (
                      <p className="text-[11px] text-slate-400 italic">Add roles above to select your designation.</p>
                    )}
                  </div>
                  {profileRoles.length > 0 && (
                    <p className="mt-2 text-[11px] text-accent font-bold">
                      This project will appear under {profileRoles.map(r => `"As ${r}"`).join(", ")} on your profile.
                    </p>
                  )}
                </div>
              </div>
            )}
            {step === 2 && (
              <div className="space-y-4">
                <p className="text-xs text-slate-400">Add or edit specifications for your project (e.g., Aspect Ratio, Frame Rate, Sound Format).</p>
                {createSpecs.map((spec, i) => (
                  <div
                    key={i}
                    draggable={isSpecDragEnabled}
                    onDragStart={() => setDraggedSpecIndex(i)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleSpecDrop(i)}
                    onDragEnd={() => {
                      setDraggedSpecIndex(null);
                      setIsSpecDragEnabled(false);
                    }}
                    className={`flex gap-3 items-end rounded-lg transition-all border border-transparent ${draggedSpecIndex === i ? "opacity-45 border-dashed border-primary bg-primary/5" : ""}`}
                  >
                    {createSpecs.length > 1 && (
                      <div
                        onMouseDown={() => setIsSpecDragEnabled(true)}
                        onMouseUp={() => setIsSpecDragEnabled(false)}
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
                        onChange={(e) => {
                          const updated = [...createSpecs];
                          updated[i] = { ...updated[i], key: e.target.value };
                          setCreateSpecs(updated);
                        }}
                        placeholder="e.g. Aspect Ratio"
                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Value</label>
                      <input
                        type="text"
                        value={spec.value}
                        onChange={(e) => {
                          const updated = [...createSpecs];
                          updated[i] = { ...updated[i], value: e.target.value };
                          setCreateSpecs(updated);
                        }}
                        placeholder="e.g. 16:9"
                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                      />
                    </div>
                    {createSpecs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setCreateSpecs(prev => prev.filter((_, idx) => idx !== i))}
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
                  onClick={() => setCreateSpecs(prev => [...prev, { key: "", value: "" }])}
                  className="btn-ghost text-xs px-4 py-2 flex items-center gap-1.5 mt-1"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  Add Specification
                </button>
              </div>
            )}
            {step === 3 && (
              <div className="space-y-5">
                <p className="text-xs text-slate-400">List any awards or official selections your project has received. (Optional)</p>
                {createAwards.map((award, i) => (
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
                    className={`glass rounded-lg p-4 space-y-4 transition-all border border-slate-200 dark:border-slate-700/80 ${draggedAwardIndex === i ? "opacity-45 border-dashed border-primary" : ""}`}
                  >
                    {/* Header row with drag handle and remove button */}
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800/80">
                      <div className="flex items-center gap-1.5 text-slate-400 select-none">
                        {createAwards.length > 1 && (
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
                      {createAwards.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setCreateAwards(prev => prev.filter((_, idx) => idx !== i))}
                          className="p-1.5 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all"
                          title="Remove Award"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Festival Name</label>
                        <input
                          type="text"
                          value={award.festival}
                          onChange={(e) => {
                            const updated = [...createAwards];
                            updated[i] = { ...updated[i], festival: e.target.value };
                            setCreateAwards(updated);
                          }}
                          placeholder="e.g. Sundance Film Festival"
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary transition-all text-slate-800 dark:text-white placeholder:text-slate-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Status / Type</label>
                        <input
                          type="text"
                          value={award.type}
                          onChange={(e) => {
                            const updated = [...createAwards];
                            updated[i] = { ...updated[i], type: e.target.value };
                            setCreateAwards(updated);
                          }}
                          placeholder="e.g. Winner, Nominee, Official Selection"
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary transition-all text-slate-800 dark:text-white placeholder:text-slate-400"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Award / Selection Category</label>
                        <input
                          type="text"
                          value={award.category}
                          onChange={(e) => {
                            const updated = [...createAwards];
                            updated[i] = { ...updated[i], category: e.target.value };
                            setCreateAwards(updated);
                          }}
                          placeholder="e.g. Best Director, Official Selection..."
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary transition-all text-slate-800 dark:text-white placeholder:text-slate-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Year</label>
                        <input
                          type="number"
                          value={award.year}
                          onChange={(e) => {
                            const updated = [...createAwards];
                            updated[i] = { ...updated[i], year: e.target.value };
                            setCreateAwards(updated);
                          }}
                          placeholder="2026"
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary transition-all text-slate-800 dark:text-white placeholder:text-slate-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Date <span className="font-normal text-slate-400">(Optional)</span></label>
                        <input
                          type="text"
                          value={award.date || ""}
                          onChange={(e) => {
                            const updated = [...createAwards];
                            updated[i] = { ...updated[i], date: e.target.value };
                            setCreateAwards(updated);
                          }}
                          placeholder="e.g. Jun 12, 2024"
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary transition-all text-slate-800 dark:text-white placeholder:text-slate-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Country <span className="font-normal text-slate-400">(Optional)</span></label>
                        <input
                          type="text"
                          value={award.country || ""}
                          onChange={(e) => {
                            const updated = [...createAwards];
                            updated[i] = { ...updated[i], country: e.target.value };
                            setCreateAwards(updated);
                          }}
                          placeholder="e.g. United States"
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary transition-all text-slate-800 dark:text-white placeholder:text-slate-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">City / Place <span className="font-normal text-slate-400">(Optional)</span></label>
                        <input
                          type="text"
                          value={award.place || ""}
                          onChange={(e) => {
                            const updated = [...createAwards];
                            updated[i] = { ...updated[i], place: e.target.value };
                            setCreateAwards(updated);
                          }}
                          placeholder="e.g. New York, NY"
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary transition-all text-slate-800 dark:text-white placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setCreateAwards(prev => [...prev, { festival: "", year: "", category: "", type: "won", country: "", place: "", date: "" }])}
                  className="btn-ghost text-xs px-4 py-2 flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                  Add Another
                </button>
              </div>
            )}
            {step === 4 && (
              <div className="space-y-5">
                <p className="text-xs text-slate-400">Add press news, reviews or feature publications for this project (Optional)</p>

                {newsItems.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">No news added yet.</p>
                ) : (
                  <div className="space-y-4">
                    {newsItems.map((item, idx) => (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={() => setDraggedNewsIndex(idx)}
                        onDragOver={e => e.preventDefault()}
                        onDrop={() => handleNewsDrop(idx)}
                        onDragEnd={() => setDraggedNewsIndex(null)}
                        className={`glass rounded-lg p-4 space-y-4 relative transition-all border ${draggedNewsIndex === idx ? 'opacity-40 border-dashed border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-700/80'}`}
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
                            onClick={() => removeNewsItem(item.id)}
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
                              onChange={(e) => updateNewsItem(item.id, 'newsName', e.target.value)}
                              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Publisher Name</label>
                            <input
                              type="text"
                              placeholder="e.g. The Hollywood Reporter"
                              value={item.publisherName}
                              onChange={(e) => updateNewsItem(item.id, 'publisherName', e.target.value)}
                              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">News URL</label>
                            <input
                              type="url"
                              placeholder="https://..."
                              value={item.newsUrl}
                              onChange={(e) => updateNewsItem(item.id, 'newsUrl', e.target.value)}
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
                                    onChange={(e) => updateNewsItem(item.id, 'thumbnailUrl', e.target.value)}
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
                                        updateNewsItem(item.id, 'thumbnailUrl', await readFileAsDataUrl(file));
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
                <button
                  type="button"
                  onClick={addNewsItem}
                  className="btn-ghost text-xs px-4 py-2 flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                  Add Another
                </button>
              </div>
            )}
            {step === 5 && (
              <div className="space-y-6">
                <p className="text-xs text-slate-400">Upload or link all media assets for your project. These will be used in your listing and festival submissions.</p>

                {/* Project Poster */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">Project Poster</p>
                  <div className="space-y-2">
                    <div className="relative">
                      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                      <input type="url" placeholder="Paste image URL (https://...)" value={createPosterUrl} onChange={(e) => setCreatePosterUrl(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all" />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or upload</span>
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                    </div>
                    <label className="block cursor-pointer">
                      <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-5 text-center hover:border-primary/50 hover:bg-primary/2 transition-all group">
                        <svg className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1.5 group-hover:text-accent/40 transition-colors" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        <p className="text-xs font-bold text-slate-500">Click to upload poster</p>
                        <ImageSpecHint spec={IMAGE_SPECS.poster} />
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const sizeError = checkImageFile(file, IMAGE_SPECS.poster);
                          if (sizeError) {
                            setPosterUploadError(sizeError);
                            e.target.value = "";
                            return;
                          }
                          setPosterUploadError("");
                          setCreatePosterUrl(await readFileAsDataUrl(file));
                        }}
                      />
                    </label>
                    {posterUploadError && <p className="text-[11px] text-red-500">{posterUploadError}</p>}
                  </div>
                </div>

                {/* Project Cover Photo */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">Project Cover Photo</p>
                  <div className="space-y-2">
                    <div className="relative">
                      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                      <input type="url" placeholder="Paste image URL (https://...)" value={createCoverPhotoUrl} onChange={(e) => setCreateCoverPhotoUrl(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all" />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or upload</span>
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                    </div>
                    <label className="block cursor-pointer">
                      <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-5 text-center hover:border-primary/50 hover:bg-primary/2 transition-all group">
                        <svg className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1.5 group-hover:text-accent/40 transition-colors" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        <p className="text-xs font-bold text-slate-500">Click to upload cover photo</p>
                        <ImageSpecHint spec={IMAGE_SPECS.landscape} />
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const sizeError = checkImageFile(file, IMAGE_SPECS.landscape);
                          if (sizeError) {
                            setCoverPhotoUploadError(sizeError);
                            e.target.value = "";
                            return;
                          }
                          setCoverPhotoUploadError("");
                          setCreateCoverPhotoUrl(await readFileAsDataUrl(file));
                        }}
                      />
                    </label>
                    {coverPhotoUploadError && <p className="text-[11px] text-red-500">{coverPhotoUploadError}</p>}
                  </div>
                </div>

                {/* Gallery Images */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">Gallery Images</p>

                  {/* Add via link */}
                  <div className="flex gap-2 mb-3">
                    <div className="relative flex-1">
                      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                      <input
                        type="url"
                        value={galleryLinkInput}
                        onChange={e => setGalleryLinkInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && addGalleryLink()}
                        placeholder="Paste image URL and press Enter or Add"
                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <button type="button" onClick={addGalleryLink} className="px-4 py-2.5 text-xs font-bold rounded-lg bg-primary/10 text-accent hover:bg-primary/20 border border-primary/20 transition-all shrink-0">Add Link</button>
                  </div>

                  {/* Items list */}
                  {galleryItems.length > 0 && (
                    <div className="space-y-2 mb-3">
                      {galleryItems.map((item, idx) => (
                        <div
                          key={item.id}
                          draggable
                          onDragStart={() => setDraggedGalleryIndex(idx)}
                          onDragOver={e => e.preventDefault()}
                          onDrop={() => handleGalleryDrop(idx)}
                          onDragEnd={() => setDraggedGalleryIndex(null)}
                          className={`flex items-center gap-3 p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-800/40 transition-all ${draggedGalleryIndex === idx ? 'opacity-40 border-dashed border-primary' : 'border-slate-200 dark:border-slate-700'}`}
                        >
                          {/* Drag handle */}
                          <div className="cursor-grab active:cursor-grabbing text-slate-300 dark:text-slate-600 hover:text-slate-500 shrink-0 select-none">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" /></svg>
                          </div>
                          {/* Thumbnail or link icon */}
                          {item.type === 'file' ? (
                            <img src={item.url} alt={item.name} className="w-10 h-10 rounded-md object-cover shrink-0 border border-slate-200 dark:border-slate-700" />
                          ) : (
                            <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                              <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{item.name}</p>
                            <p className="text-[10px] text-slate-400">{item.type === 'link' ? 'External link' : 'Uploaded file'}</p>
                          </div>
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded-full shrink-0 ${item.type === 'link' ? 'bg-primary/10 text-accent' : 'bg-[#1cac78]/10 text-[#1cac78]'}`}>
                            {item.type === 'link' ? 'LINK' : 'FILE'}
                          </span>
                          <button type="button" onClick={() => removeGalleryItem(item.id)} className="p-1.5 text-slate-300 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all shrink-0">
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
                      <svg className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1 group-hover:text-accent/40 transition-colors" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                      <p className="text-xs font-bold text-slate-500">Click to upload stills, BTS or promotional images</p>
                      <ImageSpecHint spec={IMAGE_SPECS.gallery} />
                    </div>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={addGalleryFiles} />
                  </label>
                  {galleryUploadError && <p className="text-[11px] text-red-500 mt-1.5">{galleryUploadError}</p>}
                </div>

                {/* Project Demo */}
                <VideoUploadField
                  label="Project Demo"
                  description="Visitors to your project page can see this demo. Keep the full project separate."
                  urlPlaceholder="Paste a video, audio or file sharing URL"
                  value={createTrailerUrl}
                  onValueChange={setCreateTrailerUrl}
                  uploading={trailerUploading}
                  uploadProgress={trailerUploadProgress}
                  processing={trailerProcessing}
                  error={trailerUploadError}
                  onFileSelect={(file) => uploadVideoFile(file, createTrailerUrl, setCreateTrailerUrl, setTrailerUploading, setTrailerUploadProgress, setTrailerUploadError, setCreateTrailerSizeMB, setTrailerProcessing)}
                  onRemove={() => { deleteUploadedVideo(createTrailerUrl); setCreateTrailerUrl(""); setCreateTrailerSizeMB(0); }}
                  accept="video/*,image/*"
                  fileHint={`Video (MP4, MOV, AVI — max ${MAX_VIDEO_UPLOAD_MB}MB) or image (${imageSpecHint(IMAGE_SPECS.landscape)})`}
                  isUploadedUrl={isUploadedMedia}
                />

                {/* Main Project Upload */}
                <VideoUploadField
                  label="Main Project Upload"
                  description="Full project for submissions. Check file privacy and the host’s viewing permissions."
                  urlPlaceholder="Paste a video, audio or file sharing URL"
                  value={createMainProjectUrl}
                  onValueChange={setCreateMainProjectUrl}
                  uploading={mainVideoUploading}
                  uploadProgress={mainVideoUploadProgress}
                  processing={mainVideoProcessing}
                  error={mainVideoUploadError}
                  onFileSelect={(file) => uploadVideoFile(file, createMainProjectUrl, setCreateMainProjectUrl, setMainVideoUploading, setMainVideoUploadProgress, setMainVideoUploadError, setCreateMainProjectSizeMB, setMainVideoProcessing)}
                  onRemove={() => { deleteUploadedVideo(createMainProjectUrl); setCreateMainProjectUrl(""); setCreateMainProjectSizeMB(0); }}
                  accept="video/*,image/*"
                  fileHint={`Video (MP4, MOV — max ${MAX_VIDEO_UPLOAD_MB}MB) or image (${imageSpecHint(IMAGE_SPECS.landscape)})`}
                  isUploadedUrl={isUploadedMedia}
                />

              </div>
            )}
            {step === 6 && (
              <div className="space-y-7">
                <p className="text-xs text-slate-400">Configure your project visibility and access control settings to publish it.</p>
                {/* Project Page URL */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Project Page URL</p>
                  <p className="text-xs text-slate-400 mb-3">
                    Your Project Page address on BoxOfficeZone is:{" "}
                    <span className="font-semibold text-accent underline break-all">
                      https://boxofficezone.com/projects/{createProjectSlug || "your-custom-slug"}
                    </span>
                  </p>
                  <div className="flex rounded-lg shadow-sm max-w-md">
                    <span className="inline-flex items-center px-3.5 rounded-l-lg border border-r-0 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-bold">
                      boxofficezone.com/projects/
                    </span>
                    <input
                      type="text"
                      value={createProjectSlug}
                      onChange={(e) => {
                        setIsSlugManuallyEdited(true);
                        const val = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
                        setCreateProjectSlug(val);
                      }}
                      placeholder="your-custom-slug"
                      className="flex-1 min-w-0 block w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-r-lg text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                    />
                  </div>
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
                      const locked = opt.value === "password" && !canUsePasswordProtection;
                      return (
                        <div
                          key={opt.value}
                          onClick={() => (locked ? onNavigate?.("upgrade") : setCreateFilePrivacy(opt.value as typeof createFilePrivacy))}
                          className={`relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 text-center cursor-pointer transition-all group ${locked ? "opacity-60 hover:opacity-100" : "hover:border-primary/40 hover:bg-primary/3"} ${createFilePrivacy === opt.value ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700"}`}
                        >
                          {locked && (
                            <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-wider text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded">Pro</span>
                          )}
                          <span className={`transition-colors ${createFilePrivacy === opt.value ? "text-accent" : "text-slate-400 group-hover:text-accent"}`}>{opt.icon}</span>
                          <p className="text-xs font-black text-slate-700 dark:text-slate-200">{opt.label}</p>
                          <p className="text-[10px] text-slate-400 leading-snug">{locked ? "Upgrade to Pro or Premium to password-protect your file." : opt.desc}</p>
                        </div>
                      );
                    })}
                  </div>

                  {createFilePrivacy === "password" && canUsePasswordProtection && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 max-w-md"
                    >
                      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Project File Password</label>
                      <div className="relative">
                        <input
                          type={showCreatePassword ? "text" : "password"}
                          placeholder="Enter password for file access"
                          autoComplete="new-password"
                          value={createFilePassword}
                          onChange={(e) => setCreateFilePassword(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-3.5 pr-10 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCreatePassword(!showCreatePassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-accent transition-all"
                        >
                          {showCreatePassword ? (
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
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { value: "public", label: "Public", desc: "Listed publicly for all to discover", color: "text-[#1cac78]" },
                      { value: "private", label: "Private", desc: "Hidden from public listing", color: "text-slate-500" },
                      { value: "draft", label: "Draft", desc: "Saved but not yet published", color: "text-amber-500" },
                      { value: "festival", label: "Festival Orgs", desc: "Visible only to festival organizations", color: "text-accent" },
                    ].map((opt) => {
                      const locked = (opt.value === "public" || opt.value === "festival") && !isVerified;
                      return (
                        <div
                          key={opt.value}
                          onClick={() => { if (!locked) setCreateVisibility(opt.value as typeof createVisibility); }}
                          title={locked ? "Verify your creator account to use this visibility." : undefined}
                          className={`p-3.5 rounded-xl border-2 text-center transition-all ${locked ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:border-primary/40 hover:bg-primary/3"} ${createVisibility === opt.value ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700"}`}
                        >
                          <p className={`text-xs font-black mb-1 ${opt.color}`}>{opt.label}</p>
                          <p className="text-[10px] text-slate-400 leading-snug">{locked ? "Verify your account to unlock" : opt.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Download Permissions */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Download Permissions</p>
                  <p className="text-xs text-slate-400 mb-3">By default, festivals that you submit to can show your video but may not downloaded.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
                    {[
                      { value: "request", label: "Request Permission Required", desc: "Festivals must request my permission to download my video." },
                      { value: "allow", label: "Allow Downloads", desc: "Festivals that I submit to may download my video." }
                    ].map((opt) => (
                      <div
                        key={opt.value}
                        onClick={() => setCreateDownloadPermission(opt.value as "request" | "allow")}
                        className={`flex items-start gap-3 p-3.5 rounded-xl border-2 cursor-pointer hover:border-primary/40 hover:bg-primary/3 transition-all ${createDownloadPermission === opt.value ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700"}`}
                      >
                        <div className="mt-0.5 shrink-0">
                          <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${createDownloadPermission === opt.value ? "border-primary bg-primary" : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"}`}>
                            {createDownloadPermission === opt.value && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-black text-slate-700 dark:text-slate-200">{opt.label}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{opt.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {submitError && (
          <div className="mt-6 p-3 bg-red/10 border border-red/20 text-red rounded-lg text-xs font-medium">{submitError}</div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between mt-8 pt-5 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={() => setStep(Math.max(0, step - 1))}
            disabled={step === 0}
            className="btn-ghost text-sm px-5 py-2.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          {step < steps.length - 1 ? (
            <button onClick={() => setStep(step + 1)} className="btn-red text-sm px-6 py-2.5">
              Continue
            </button>
          ) : (
            <button onClick={handleSubmitClick} disabled={submitting} className="btn-red text-sm px-6 py-2.5 disabled:opacity-60">
              {submitting ? "Submitting…" : "Submit Project"}
            </button>
          )}
        </div>
      </div>

      {showAgreement && (
        <ProjectSubmissionAgreementModal
          onCancel={() => setShowAgreement(false)}
          onAgree={handleSubmit}
          submitting={submitting}
        />
      )}
    </div>
  );
}


export default CreateProjectPanel;
