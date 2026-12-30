"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { creator, contactVisibilityLevel, creatorContactVisibility, creatorEducation, creatorAccreditation } from "@/lib/creators";
import { SocialLink } from "@/lib/data";
import GalleryMediaSection from "./GalleryMediaSection";
import { NewsItem } from "./types";
import { IMAGE_SPECS, checkImageFile } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";
import { LinkListInput, VERIFICATION_CONFIDENTIALITY_NOTE, isHttpLink } from "@/components/VerificationInputs";

// ─── Profile Verification ──────────────────────────────────────────────────
// Backed by real DB models (CreatorVerificationRequest / CreatorProfile.isVerified),
// reviewed on the admin Verifications page — GET/POST /api/v1/creator/verification.

export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";

export type VerificationState = {
  status: VerificationStatus;
  submittedAt: string | null;
  reviewNote: string | null;
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function VerificationModal({
  state,
  onClose,
  onSubmitted,
}: {
  state: VerificationState;
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const { status, submittedAt, reviewNote } = state;
  const [idProofFile, setIdProofFile] = useState<File | null>(null);
  const [contactInfo, setContactInfo] = useState("");
  const [pastWorkLinks, setPastWorkLinks] = useState<string[]>([""]);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const linksValid = pastWorkLinks.every((l) => !l.trim() || isHttpLink(l));
  const canSubmit = !!idProofFile && !!contactInfo.trim() && linksValid && !busy;

  const submit = async () => {
    if (!idProofFile) return;
    setBusy(true);
    setSubmitError("");
    try {
      const idProof = await readFileAsDataUrl(idProofFile);
      const res = await fetch("/api/v1/creator/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idProof,
          idProofFilename: idProofFile.name,
          contactInfo: contactInfo.trim(),
          pastWorkLinks: pastWorkLinks.map((l) => l.trim()).filter(Boolean),
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setSubmitError(json?.error?.message || "Failed to submit. Please try again.");
        return;
      }
      setJustSubmitted(true);
      onSubmitted();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0 flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">Creator Verification Details</h2>
            <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">Required to make your profile public or festival-visible.</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {justSubmitted && (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
                <svg className="w-7 h-7 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
              </div>
              <p className="text-sm font-black text-slate-900 dark:text-white">Submitted for Verification</p>
              <p className="text-xs text-slate-500 dark:text-slate-300 max-w-sm mx-auto">
                We&apos;ve received your documents. You will get a response within <span className="font-bold text-slate-700 dark:text-slate-100">24–48 hours</span>.
              </p>
            </div>
          )}

          {!justSubmitted && status === "verified" && (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
                <svg className="w-7 h-7 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
              </div>
              <p className="text-sm font-black text-slate-900 dark:text-white">You&apos;re Verified!</p>
              <p className="text-xs text-slate-500 dark:text-slate-300 max-w-sm mx-auto">Your identity and past work have been verified. You can now switch your profile to any visibility.</p>
            </div>
          )}

          {!justSubmitted && status === "pending" && (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 rounded-full bg-amber-400/10 flex items-center justify-center mx-auto">
                <svg className="w-7 h-7 text-amber-500 animate-pulse" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <p className="text-sm font-black text-slate-900 dark:text-white">Verification In Progress</p>
              <p className="text-xs text-slate-500 dark:text-slate-300 max-w-sm mx-auto">
                We&apos;ve received your documents{submittedAt ? ` on ${new Date(submittedAt).toLocaleDateString()}` : ""}. You will get a response within <span className="font-bold text-slate-700 dark:text-slate-100">24–48 hours</span>.
              </p>
            </div>
          )}

          {!justSubmitted && (status === "unverified" || status === "rejected") && (
            <div className="space-y-4">
              {status === "rejected" && (
                <div className="p-3 rounded-lg border border-[#e22635]/25 bg-[#e22635]/5">
                  <p className="text-xs font-bold text-[#e22635]">Your last submission was rejected</p>
                  {reviewNote && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{reviewNote}</p>}
                </div>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
                To keep BoxOfficeZone trustworthy for festivals and audiences, we verify creators before making profiles publicly visible. Upload the details below to submit for review.{" "}
                {VERIFICATION_CONFIDENTIALITY_NOTE}
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  ID Proof <span className="text-red-500">*</span>
                </label>
                <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 cursor-pointer hover:border-primary/50 transition-all">
                  <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  <span className="text-xs text-slate-500 dark:text-slate-400 truncate flex-1">{idProofFile?.name || "Upload any government ID"}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    onChange={(e) => setIdProofFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                <p className="text-[10px] text-slate-400 mt-1">Accepted: Citizen ID, Passport, Driving License</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Contact Information for Creator <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="Name, phone, and email"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Past Work Attachment <span className="font-normal text-slate-400">(optional — up to 5 links can be shared)</span>
                </label>
                <LinkListInput links={pastWorkLinks} onChange={setPastWorkLinks} />
              </div>

              {submitError && <p className="text-[11px] text-[#e22635]">{submitError}</p>}
            </div>
          )}
        </div>

        {!justSubmitted && (status === "unverified" || status === "rejected") && (
          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 flex items-center justify-end gap-3">
            <button onClick={onClose} className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
              Cancel
            </button>
            <button
              onClick={submit}
              disabled={!canSubmit}
              className="px-6 py-2.5 rounded-lg text-sm font-bold btn-red text-white shadow-md transition-all disabled:opacity-50"
            >
              {busy ? "Submitting…" : "Submit for Verification"}
            </button>
          </div>
        )}

        {(justSubmitted || status === "verified" || status === "pending") && (
          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 flex items-center justify-end">
            <button onClick={onClose} className="px-6 py-2.5 rounded-lg text-sm font-bold btn-red text-white shadow-md transition-all">
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Edit Profile Panel ───────────────────────────────────────────────────────

const SOCIAL_PLATFORMS = ["Instagram", "Twitter", "Facebook", "LinkedIn", "YouTube", "Vimeo", "IMDb", "Threads", "BlueSky", "Reddit", "Stage32", "Backstage", "Letterboxd"];

const VISIBILITY_ICON: Record<string, React.ReactNode> = {
  public: <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178zM15 12a3 3 0 11-6 0 3 3 0 016 0z" />,
  festival: <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />,
  private: <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 00-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />,
};

const VISIBILITY_OPTIONS: { value: "public" | "festival" | "private"; label: string; desc: string; color: string }[] = [
  { value: "public", label: "Public", desc: "Anyone can see this", color: "#1cac78" },
  { value: "festival", label: "Festivals", desc: "Verified organisers only", color: "#f59e0b" },
  { value: "private", label: "Private", desc: "Only you", color: "#e22635" },
];

// Declared at module scope (not inside EditProfilePanel) so it keeps a stable
// component identity across renders — defining it inside the panel body made
// React remount the underlying <input> (and drop focus) on every keystroke.
function InputField({
  label,
  placeholder,
  value,
  onChange,
  type = "text",
  hint
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  hint?: string
}) {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">{label}</label>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
      />
      {hint && <p className="text-[10px] text-slate-400 mt-1">{hint}</p>}
    </div>
  );
}

function EditProfilePanel({
  user,
  creator,
  onSave,
  autoOpenVerification,
  onAutoOpenVerificationHandled,
}: {
  user: { name: string; email: string; image: string } | null;
  creator: creator | null;
  onSave: (updated: creator) => void;
  autoOpenVerification?: boolean;
  onAutoOpenVerificationHandled?: () => void;
}) {
  const [tab, setTab] = useState<"personal" | "social" | "news" | "education" | "recognition" | "contact" | "media" | "publish">("personal");
  const [saved, setSaved] = useState(false);

  const [newsItems, setNewsItems] = useState<NewsItem[]>(
    creator?.news && creator.news.length > 0
      ? creator.news.map((art, idx) => ({
        id: idx,
        newsName: art.title,
        publisherName: art.source,
        thumbnailUrl: art.imageUrl || "",
        newsUrl: art.url,
      }))
      : [{ id: 1, newsName: "", publisherName: "", thumbnailUrl: "", newsUrl: "" }]
  );
  const [draggedNewsIndex, setDraggedNewsIndex] = useState<number | null>(null);
  const [photos, setPhotos] = useState<string[]>(creator?.gallery || []);
  const [attachments, setAttachments] = useState<Array<{
    id: number;
    title: string;
    fileSize?: string;
    fileType?: "file" | "link";
    url: string;
  }>>(
    creator?.attachments && creator.attachments.length > 0
      ? creator.attachments.map((att, idx) => ({
        id: idx,
        title: att.title,
        fileSize: att.fileSize || "External Link",
        fileType: (att.fileType as "file" | "link") || (att.fileSize ? "file" : "link"),
        url: att.url,
      }))
      : []
  );
  const [resumeLinkInput, setResumeLinkInput] = useState("");
  const [draggedAttachmentIndex, setDraggedAttachmentIndex] = useState<number | null>(null);
  const [attachmentSectionLabel, setAttachmentSectionLabel] = useState("Files & Attachments");

  const handleAttachmentDrop = (targetIndex: number) => {
    if (draggedAttachmentIndex === null || draggedAttachmentIndex === targetIndex) return;
    const updated = [...attachments];
    const [moved] = updated.splice(draggedAttachmentIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setAttachments(updated);
    setDraggedAttachmentIndex(null);
  };

  const [profileImage, setProfileImage] = useState(creator?.profileImage || user?.image || "");
  const [bannerImage, setBannerImage] = useState(creator?.bannerImage || "");
  const [profileImageError, setProfileImageError] = useState("");
  const [bannerImageError, setBannerImageError] = useState("");

  const MAX_BANNER_LANGUAGES = 2;
  const [languages, setLanguages] = useState<string[]>(creator?.languages ?? []);
  const [languagesDropdownOpen, setLanguagesDropdownOpen] = useState(false);

  const toggleLanguage = (lang: string) => {
    setLanguages(prev => {
      if (prev.includes(lang)) return prev.filter(l => l !== lang);
      if (prev.length >= MAX_BANNER_LANGUAGES) return prev;
      return [...prev, lang];
    });
  };

  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(
    creator?.socialLinks || []
  );

  const [educationItems, setEducationItems] = useState<creatorEducation[]>(
    creator?.education && creator.education.length > 0
      ? creator.education
      : [{ degree: "", institution: "", year: "", fieldOfStudy: "" }]
  );

  const addEducationItem = () => {
    setEducationItems((prev) => [
      ...prev,
      { degree: "", institution: "", year: "", fieldOfStudy: "" },
    ]);
  };

  const removeEducationItem = (index: number) => {
    setEducationItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateEducationItem = (
    index: number,
    field: keyof creatorEducation,
    value: string
  ) => {
    setEducationItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const [draggedEducationIndex, setDraggedEducationIndex] = useState<number | null>(null);

  const handleEducationDrop = (targetIndex: number) => {
    if (draggedEducationIndex === null || draggedEducationIndex === targetIndex) return;
    const updated = [...educationItems];
    const [moved] = updated.splice(draggedEducationIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setEducationItems(updated);
    setDraggedEducationIndex(null);
  };

  const [accreditationItems, setAccreditationItems] = useState<creatorAccreditation[]>(
    creator?.accreditations && creator.accreditations.length > 0
      ? creator.accreditations
      : [{ organization: "", title: "", date: "", description: "", country: "" }]
  );

  const addAccreditationItem = () => {
    setAccreditationItems((prev) => [
      ...prev,
      { organization: "", title: "", date: "", description: "", country: "" },
    ]);
  };

  const removeAccreditationItem = (index: number) => {
    setAccreditationItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateAccreditationItem = (
    index: number,
    field: keyof creatorAccreditation,
    value: string
  ) => {
    setAccreditationItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const [draggedAccreditationIndex, setDraggedAccreditationIndex] = useState<number | null>(null);

  const handleAccreditationDrop = (targetIndex: number) => {
    if (draggedAccreditationIndex === null || draggedAccreditationIndex === targetIndex) return;
    const updated = [...accreditationItems];
    const [moved] = updated.splice(draggedAccreditationIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setAccreditationItems(updated);
    setDraggedAccreditationIndex(null);
  };

  const getSocialUrl = (platform: string) => {
    const link = socialLinks.find(
      (l) => l.platform.toLowerCase() === platform.toLowerCase()
    );
    return link ? link.url : "";
  };

  const updateSocialUrl = (platform: string, url: string) => {
    setSocialLinks((prev) => {
      const exists = prev.some(
        (l) => l.platform.toLowerCase() === platform.toLowerCase()
      );
      if (exists) {
        return prev.map((l) =>
          l.platform.toLowerCase() === platform.toLowerCase() ? { ...l, url } : l
        );
      } else {
        return [...prev, { platform: platform as SocialLink["platform"], url }];
      }
    });
  };
  const [profileUrl, setProfileUrl] = useState(creator?.username || "your-name");
  const [tempProfileUrl, setTempProfileUrl] = useState(creator?.username || "your-name");
  const [pendingRequest, setPendingRequest] = useState<string | null>(null);
  const [usernameChangedOnce, setUsernameChangedOnce] = useState(false);
  const [usernameCheck, setUsernameCheck] = useState<{ checking: boolean; checkedValue: string; available: boolean; suggestions: string[] } | null>(null);
  const [urlChangeBusy, setUrlChangeBusy] = useState(false);
  const [urlChangeError, setUrlChangeError] = useState("");

  const loadUrlChangeState = () => {
    fetch("/api/v1/creator/profile/url-change-request")
      .then((r) => r.json())
      .then((json) => {
        if (!json?.data) return;
        setUsernameChangedOnce(!!json.data.changedOnce);
        setProfileUrl(json.data.currentValue);
        setTempProfileUrl(json.data.currentValue);
        setPendingRequest(json.data.pending?.requestedValue ?? null);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadUrlChangeState();
  }, []);

  const checkUsernameAvailability = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setUsernameCheck({ checking: true, checkedValue: trimmed, available: false, suggestions: [] });
    try {
      const res = await fetch(`/api/v1/creator/profile/check-username?username=${encodeURIComponent(trimmed)}`);
      const json = await res.json().catch(() => ({ data: null }));
      if (json.data) {
        setUsernameCheck({ checking: false, checkedValue: trimmed, available: json.data.available, suggestions: json.data.suggestions ?? [] });
      } else {
        setUsernameCheck(null);
      }
    } catch {
      setUsernameCheck(null);
    }
  };

  const submitUsernameChange = async (value: string) => {
    setUrlChangeBusy(true);
    setUrlChangeError("");
    try {
      const res = await fetch("/api/v1/creator/profile/url-change-request", {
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
        setProfileUrl(json.data.value);
        setTempProfileUrl(json.data.value);
        setUsernameChangedOnce(true);
        setUsernameCheck(null);
      } else if (json.data.outcome === "requested") {
        setPendingRequest(json.data.value);
      }
    } catch {
      setUrlChangeError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setUrlChangeBusy(false);
    }
  };

  const cancelUsernameChange = async () => {
    setUrlChangeBusy(true);
    setUrlChangeError("");
    try {
      await fetch("/api/v1/creator/profile/url-change-request", { method: "DELETE" });
      setPendingRequest(null);
      setTempProfileUrl(profileUrl);
    } finally {
      setUrlChangeBusy(false);
    }
  };
  const [profileVisibility, setProfileVisibility] = useState<"all" | "festival" | "private">(creator?.profileVisibility ?? "private");
  const [verification, setVerification] = useState<VerificationState>({ status: "unverified", submittedAt: null, reviewNote: null });
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const verificationStatus = verification.status;

  const loadVerification = () => {
    fetch("/api/v1/creator/verification")
      .then((r) => r.json())
      .then((json) => {
        if (json?.data) setVerification({ status: json.data.status, submittedAt: json.data.submittedAt, reviewNote: json.data.reviewNote });
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadVerification();
  }, []);

  const [wasRequested, setWasRequested] = useState(false);
  if (!!autoOpenVerification !== wasRequested) {
    setWasRequested(!!autoOpenVerification);
    if (autoOpenVerification) setShowVerificationModal(true);
  }
  useEffect(() => {
    if (autoOpenVerification) onAutoOpenVerificationHandled?.();
  }, [autoOpenVerification, onAutoOpenVerificationHandled]);

  const handleVisibilitySelect = (value: "all" | "festival" | "private") => {
    if (value === "private" || verificationStatus === "verified") {
      setProfileVisibility(value);
      return;
    }
    setShowVerificationModal(true);
  };
  const [contactVisibility, setContactVisibility] = useState<Required<creatorContactVisibility>>({
    email: creator?.contactVisibility?.email || "public",
    phone: creator?.contactVisibility?.phone || "public",
    company: creator?.contactVisibility?.company || "public",
    registration: creator?.contactVisibility?.registration || "private",
    address: creator?.contactVisibility?.address || "public",
    postalCode: creator?.contactVisibility?.postalCode || "public",
    city: creator?.contactVisibility?.city || "public",
    country: creator?.contactVisibility?.country || "public",
  });
  const [showTrackRecord, setShowTrackRecord] = useState(creator?.showTrackRecord ?? true);
  const [showAwards, setShowAwards] = useState(creator?.showAwards ?? true);
  const [openVisibilityKey, setOpenVisibilityKey] = useState<keyof creatorContactVisibility | null>(null);
  const setFieldVisibility = (field: keyof creatorContactVisibility, level: contactVisibilityLevel) => {
    setContactVisibility(prev => ({ ...prev, [field]: level }));
  };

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

  const [formData, setFormData] = useState({
    name: creator?.name || user?.name || "",
    username: creator?.username || "",
    designation: creator?.designation || "",
    city: creator?.city || "",
    country: creator?.country || "",
    language: creator?.language || "English",
    companyName: creator?.companyName || "",
    companyRegistrationNumber: creator?.companyRegistrationNumber || "",
    memberSince: creator?.memberSince || "",
    bio: creator?.bio || "",
    phone: creator?.phone || "",
    address: creator?.address || "",
    postalCode: creator?.postalCode || "",
    personalDetails: {
      birthDate: creator?.personalDetails?.birthDate || "",
      livesIn: creator?.personalDetails?.livesIn || "",
      gender: creator?.personalDetails?.gender || "",
      nationality: creator?.personalDetails?.nationality || "",
      height: creator?.personalDetails?.height || "",
      weight: creator?.personalDetails?.weight || "",
      zodiacSign: creator?.personalDetails?.zodiacSign || "",
      eyeColor: creator?.personalDetails?.eyeColor || "",
      skinColor: creator?.personalDetails?.skinColor || "",
      married: creator?.personalDetails?.married || "",
      children: creator?.personalDetails?.children || "",
    }
  });

  // A single optional custom personal detail (label + value). Null until the user adds it.
  const [customField, setCustomField] = useState<{ label: string; value: string } | null>(
    creator?.personalDetails?.customField ?? null
  );

  const updateField = <K extends keyof typeof formData>(field: K, value: (typeof formData)[K]) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const updatePersonalField = (field: keyof typeof formData.personalDetails, value: string) => {
    setFormData(prev => ({
      ...prev,
      personalDetails: {
        ...prev.personalDetails,
        [field]: value
      }
    }));
  };

  const tabs = [
    { id: "personal" as const, label: "Profile Info" },
    { id: "social" as const, label: "Social" },
    { id: "news" as const, label: "News" },
    { id: "education" as const, label: "Education" },
    { id: "recognition" as const, label: "Recognition" },
    { id: "contact" as const, label: "Contact" },
    { id: "media" as const, label: "Media Upload" },
    { id: "publish" as const, label: "Publish" },
  ];
  const activeStepIndex = tabs.findIndex(t => t.id === tab);

  const isTabComplete = (tabId: typeof tab) => {
    switch (tabId) {
      case "personal":
        return !!formData.name && !!formData.designation && !!formData.bio;
      case "social":
        return true;
      case "news":
        return newsItems.some(a => a.newsName.trim());
      case "education":
        return true;
      case "recognition":
        return true;
      case "contact":
        return !!formData.phone || !!formData.address;
      case "media":
        return true;
      case "publish":
        return !!formData.name && !!formData.designation;
      default:
        return false;
    }
  };

  const completedTabsCount = tabs.filter(t => isTabComplete(t.id)).length;
  const profileCompletionPercent = Math.round((completedTabsCount / tabs.length) * 100);
  const isProfileComplete = profileCompletionPercent === 100;

  const handleSave = () => {
    if (creator) {
      onSave({
        ...creator,
        name: formData.name,
        username: formData.username,
        designation: formData.designation,
        city: formData.city,
        country: formData.country,
        language: formData.language,
        languages,
        showLanguagesOnBanner: true,
        companyName: formData.companyName,
        companyRegistrationNumber: formData.companyRegistrationNumber,
        memberSince: formData.memberSince,
        bio: formData.bio,
        phone: formData.phone,
        address: formData.address,
        postalCode: formData.postalCode,
        contactVisibility,
        showTrackRecord,
        showAwards,
        profileVisibility,
        personalDetails: {
          ...formData.personalDetails,
          ...(customField ? { customField } : {}),
        },
        profileImage,
        bannerImage,
        education: educationItems,
        accreditations: accreditationItems.filter(a => a.organization.trim()),
        socialLinks: socialLinks,
        gallery: photos,
        news: newsItems
          .filter(art => art.newsName.trim())
          .map(art => ({
            title: art.newsName,
            source: art.publisherName,
            date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
            url: art.newsUrl,
            imageUrl: art.thumbnailUrl || "",
          })),
        attachments: attachments
          .filter(att => att.title.trim())
          .map(att => ({
            title: att.title,
            fileSize: att.fileSize,
            fileType: att.fileType,
            url: att.url,
          })),
      });
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  // Contact field with an inline per-field visibility selector (Public / Festivals / Private).
  // Defined as a plain function (not a component) so inputs keep focus between renders.
  const contactField = ({
    fieldKey,
    label,
    placeholder,
    value,
    onChange,
    type = "text",
    hint,
    disabled = false,
    className = "",
    visibilityLocked = false,
  }: {
    fieldKey: keyof creatorContactVisibility;
    label: string;
    placeholder: string;
    value: string;
    onChange: (val: string) => void;
    type?: string;
    hint?: string;
    disabled?: boolean;
    className?: string;
    visibilityLocked?: boolean;
  }) => {
    const level = contactVisibility[fieldKey];
    return (
      <div key={fieldKey} className={className}>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label className="text-xs font-bold text-slate-600 dark:text-slate-400">{label}</label>
          {visibilityLocked ? (
            <span className="flex items-center gap-1.5 pl-1.5 pr-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-500 dark:text-slate-400">
              <svg className="w-3 h-3" style={{ color: VISIBILITY_OPTIONS.find(o => o.value === "private")!.color }} fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                {VISIBILITY_ICON.private}
              </svg>
              Private
            </span>
          ) : (() => {
            const current = VISIBILITY_OPTIONS.find(o => o.value === level)!;
            const open = openVisibilityKey === fieldKey;
            return (
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setOpenVisibilityKey(open ? null : fieldKey)}
                  className={`flex items-center gap-1.5 pl-1.5 pr-1 py-0.5 rounded-md border text-[10px] font-bold transition-all ${open ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700 hover:border-primary/40"}`}
                  aria-haspopup="listbox"
                  aria-expanded={open}
                  aria-label={`${label} visibility`}
                >
                  <svg className="w-3 h-3" style={{ color: current.color }} fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                    {VISIBILITY_ICON[current.value]}
                  </svg>
                  <span className="text-slate-600 dark:text-slate-300">{current.label}</span>
                  <svg className={`w-3 h-3 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                </button>
                <AnimatePresence>
                  {open && (
                    <>
                      <div className="fixed inset-0 z-20" onClick={() => setOpenVisibilityKey(null)} />
                      <motion.ul
                        initial={{ opacity: 0, y: -4, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.97 }}
                        transition={{ duration: 0.12 }}
                        role="listbox"
                        className="absolute right-0 z-30 mt-1.5 w-44 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden p-1"
                      >
                        {VISIBILITY_OPTIONS.map(opt => {
                          const active = opt.value === level;
                          return (
                            <li key={opt.value}>
                              <button
                                type="button"
                                role="option"
                                aria-selected={active}
                                onClick={() => { setFieldVisibility(fieldKey, opt.value); setOpenVisibilityKey(null); }}
                                className={`w-full flex items-start gap-2 px-2 py-1.5 rounded-md text-left transition-colors ${active ? "bg-primary/8" : "hover:bg-slate-50 dark:hover:bg-slate-800"}`}
                              >
                                <svg className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: opt.color }} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                  {VISIBILITY_ICON[opt.value]}
                                </svg>
                                <span className="flex-1 min-w-0">
                                  <span className={`block text-[11px] font-bold ${active ? "text-accent" : "text-slate-700 dark:text-slate-200"}`}>{opt.label}</span>
                                  <span className="block text-[10px] text-slate-400 leading-tight">{opt.desc}</span>
                                </span>
                                {active && (
                                  <svg className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </motion.ul>
                    </>
                  )}
                </AnimatePresence>
              </div>
            );
          })()}
        </div>
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        />
        {hint && <p className="text-[10px] text-slate-400 mt-1">{hint}</p>}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass rounded-lg p-6">
        <div className="flex flex-col md:flex-row items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-1">Manage Profile</h2>
            <p className="text-sm text-slate-400">Update your public creator profile visible to festival organisers.</p>
          </div>
          <div className="profile-actions flex flex-wrap items-center gap-2.5">
            <a
              href={`/creators/${profileUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost text-sm px-5 py-2.5 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
              View Profile
            </a>
            <button
              onClick={handleSave}
              className={`btn-red text-sm px-5 py-2.5 flex items-center gap-2 transition-all ${saved ? "bg-[#1cac78]" : ""}`}
            >
              {saved ? (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  Saved
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>

        {/* Profile Completion */}
        {(() => {
          // "Complete" only means the dashboard tabs are filled in — it says
          // nothing about whether the profile is actually reachable by
          // anyone. Fold in the real profileVisibility setting so this
          // banner can't claim "You're Public!" for a profile the creator
          // has set to Private or Festival-only.
          const isActuallyPublic = isProfileComplete && profileVisibility === "all";
          const isFestivalOnly = isProfileComplete && profileVisibility === "festival";
          const statusColor = isActuallyPublic ? "#1cac78" : isFestivalOnly ? "#f59e0b" : isProfileComplete ? "#0177cf" : "#f59e0b";
          const statusLabel = !isProfileComplete
            ? "Complete your profile to go public"
            : isActuallyPublic
            ? "Profile Complete — You're Public!"
            : isFestivalOnly
            ? "Profile Complete — Visible to Festivals Only"
            : "Profile Complete — Currently Private";
          return (
            <div className="rounded-xl border p-3 mb-6 transition-all" style={{ borderColor: `${statusColor}40`, backgroundColor: `${statusColor}0d` }}>
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${statusColor}26`, color: statusColor }}>
                  {isActuallyPublic ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 00-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-black" style={{ color: statusColor }}>
                      {statusLabel}
                    </p>
                    <span className="text-[10px] font-black shrink-0" style={{ color: statusColor }}>
                      {completedTabsCount} of {tabs.length}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden mt-1.5">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${profileCompletionPercent}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="h-full rounded-full"
                      style={{ background: isProfileComplete ? statusColor : "linear-gradient(to right, #fbbf24, var(--brand))" }}
                    />
                  </div>
                </div>
              </div>
              {!isProfileComplete && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {tabs.filter(t => !isTabComplete(t.id)).map(t => (
                    <button
                      key={t.id}
                      onClick={() => setTab(t.id)}
                      className="text-[10px] font-bold px-2 py-1 rounded-md border border-amber-400/30 text-amber-600 dark:text-amber-400 bg-white/60 dark:bg-slate-900/40 hover:bg-amber-400/10 transition-all"
                    >
                      + {t.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 mb-6 pb-1">
          {tabs.map((t, i) => {
            const active = tab === t.id;
            const complete = i < activeStepIndex;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap border transition-all flex-shrink-0 ${active
                  ? "bg-primary text-white border-primary shadow"
                  : complete
                    ? "border-[#1cac78]/40 text-[#1cac78] bg-[#1cac78]/6"
                    : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40"
                  }`}
              >
                {complete && !active ? (
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <span className={`w-4 h-4 text-[10px] font-black rounded flex items-center justify-center shrink-0 ${active ? "bg-white/20" : "bg-slate-200 dark:bg-slate-700 text-slate-500"}`}>
                    {i + 1}
                  </span>
                )}
                {t.label}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {/* ── Personal Info ── */}
            {tab === "personal" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <InputField label="Full Name" placeholder="Your full name" value={formData.name} onChange={(val) => updateField("name", val)} />
                <InputField label="Designation" placeholder="e.g. Filmmaker, Screenwriter, Composer" value={formData.designation} onChange={(val) => updateField("designation", val)} />
                <InputField label="City" placeholder="e.g. Lisbon, Berlin, Los Angeles" value={formData.city} onChange={(val) => updateField("city", val)} />
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Country</label>
                  <select
                    value={formData.country}
                    onChange={(e) => updateField("country", e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                  >
                    <option value="">Select country...</option>
                    {["United States", "United Kingdom", "Germany", "France", "Portugal", "Italy", "Spain", "Japan", "South Korea", "Nigeria", "India", "Australia", "Canada", "Brazil"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Main Language Known</label>
                  <select
                    required
                    value={formData.language}
                    onChange={(e) => updateField("language", e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                  >
                    {["English", "Portuguese", "German", "French", "Spanish", "Japanese", "Korean", "Mandarin Chinese", "Arabic", "Yoruba"].map((lang) => (
                      <option key={lang} value={lang}>{lang}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">Other Language(s) Known <span className="font-normal text-slate-400">(Optional)</span></label>
                    <span className="text-[10px] text-slate-400">{languages.length}/{MAX_BANNER_LANGUAGES} selected</span>
                  </div>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setLanguagesDropdownOpen(v => !v)}
                      className="w-full flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-left focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                    >
                      <span className={`flex flex-wrap gap-1.5 ${languages.length === 0 ? "text-slate-400" : ""}`}>
                        {languages.length === 0
                          ? "Select up to 2 languages..."
                          : languages.map((lang) => (
                            <span key={lang} className="px-2 py-0.5 rounded-full bg-primary/10 text-accent text-xs font-bold">{lang}</span>
                          ))}
                      </span>
                      <svg className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${languagesDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {languagesDropdownOpen && (
                      <>
                        <div className="fixed inset-0 z-30" onClick={() => setLanguagesDropdownOpen(false)} />
                        <div className="absolute left-0 right-0 top-full mt-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg p-1 z-40 max-h-56 overflow-y-auto">
                          {["English", "Portuguese", "German", "French", "Spanish", "Japanese", "Korean", "Mandarin Chinese", "Arabic", "Yoruba"].map((lang) => {
                            const selected = languages.includes(lang);
                            const disabled = !selected && languages.length >= MAX_BANNER_LANGUAGES;
                            return (
                              <button
                                key={lang}
                                type="button"
                                disabled={disabled}
                                onClick={() => toggleLanguage(lang)}
                                className={`w-full flex items-center justify-between gap-2 text-left text-xs px-2.5 py-1.5 rounded-md font-semibold transition-colors ${selected
                                  ? "bg-primary/10 text-accent"
                                  : disabled
                                    ? "text-slate-300 dark:text-slate-600 cursor-not-allowed"
                                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white"
                                  }`}
                              >
                                {lang}
                                {selected && (
                                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                  </svg>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Biography</label>
                  <textarea
                    rows={6}
                    placeholder="Write a compelling biography about yourself, your craft, and your body of work..."
                    value={formData.bio}
                    onChange={(e) => updateField("bio", e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all resize-none"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Shown at the top of your public creator profile. Max 500 characters recommended.</p>
                </div>

                {/* Files & Attachments (Resume, Portfolio, Certificates, etc.) */}
                <div className="md:col-span-2 pt-5 mt-2">
                  <div className="mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <input
                      type="text"
                      value={attachmentSectionLabel}
                      onChange={(e) => setAttachmentSectionLabel(e.target.value)}
                      className="bg-transparent text-[10px] font-black text-slate-400 uppercase tracking-widest focus:outline-none border-b border-transparent hover:border-slate-300 dark:hover:border-slate-600 focus:border-primary transition-all w-full"
                    />
                    <p className="text-[10px] text-slate-500 mt-0.5 normal-case font-normal">(Resumes, Portfolios, Certificates, etc.)</p>
                  </div>

                  {/* Link insertion input */}
                  <div className="flex gap-2 mb-3">
                    <div className="relative flex-1">
                      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                      <input
                        type="url"
                        placeholder="Paste file/document URL (https://...) and press Add Link"
                        value={resumeLinkInput}
                        onChange={(e) => setResumeLinkInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const url = resumeLinkInput.trim();
                            if (url) {
                              setAttachments(prev => [...prev, { id: Date.now(), title: url, fileSize: "External Link", type: "link", url }]);
                              setResumeLinkInput("");
                            }
                          }
                        }}
                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const url = resumeLinkInput.trim();
                        if (url) {
                          setAttachments(prev => [...prev, { id: Date.now(), title: url, fileSize: "External Link", type: "link", url }]);
                          setResumeLinkInput("");
                        }
                      }}
                      className="px-4 py-2.5 text-xs font-bold rounded-lg bg-primary/10 text-accent hover:bg-primary/20 border border-primary/20 transition-all shrink-0"
                    >
                      Add Link
                    </button>
                  </div>

                  {/* Attachment items list */}
                  {attachments.length > 0 && (
                    <div className="space-y-2 mb-3">
                      {attachments.map((item, idx) => (
                        <div
                          key={item.id}
                          draggable
                          onDragStart={() => setDraggedAttachmentIndex(idx)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => handleAttachmentDrop(idx)}
                          onDragEnd={() => setDraggedAttachmentIndex(null)}
                          className={`flex items-center gap-3 p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-800/40 transition-all ${draggedAttachmentIndex === idx ? 'opacity-40 border-dashed border-primary' : 'border-slate-200 dark:border-slate-700'}`}
                        >
                          <div className="cursor-grab active:cursor-grabbing text-slate-300 dark:text-slate-600 hover:text-slate-500 shrink-0 select-none">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" /></svg>
                          </div>
                          <div className="w-10 h-10 rounded-md bg-amber-500/10 flex items-center justify-center shrink-0">
                            {item.fileType === 'link' ? (
                              <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                            ) : (
                              <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <input
                              type="text"
                              value={item.title}
                              onChange={(e) => {
                                setAttachments(prev => prev.map(a => a.id === item.id ? { ...a, title: e.target.value } : a));
                              }}
                              placeholder="Set attachment title..."
                              className="w-full bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-600 focus:border-primary focus:outline-none text-xs font-semibold text-slate-800 dark:text-white pb-0.5 transition-all"
                            />
                            <p className="text-[10px] text-slate-400 truncate mt-0.5">{item.url} · {item.fileSize}</p>
                          </div>
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded-full shrink-0 ${item.fileType === 'link' ? 'bg-primary/10 text-accent' : 'bg-[#1cac78]/10 text-[#1cac78]'}`}>
                            {item.fileType === 'link' ? 'LINK' : 'FILE'}
                          </span>
                          <button type="button" onClick={() => setAttachments(prev => prev.filter(a => a.id !== item.id))} className="p-1.5 text-slate-300 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all shrink-0">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                        </div>
                      ))}
                      <p className="text-[10px] text-slate-400 text-center mt-1">Drag items to reorder</p>
                    </div>
                  )}

                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or</span>
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                  </div>

                  {/* Add via file upload */}
                  <label className="block cursor-pointer">
                    <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-5 text-center hover:border-primary/50 hover:bg-primary/2 transition-all group">
                      <svg className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1 group-hover:text-accent/40 transition-colors" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                      <p className="text-xs font-bold text-slate-500">Click to upload files (resumes, CVs, portfolios, certificates, etc.)</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">PDF, DOC, DOCX — Max 10MB per file · Select multiple at once</p>
                    </div>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      className="hidden"
                      onChange={async (e) => {
                        const files = Array.from(e.target.files || []);
                        e.target.value = "";
                        const items = await Promise.all(files.map(async file => {
                          const sizeKb = file.size / 1024;
                          const size = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${Math.round(sizeKb)} KB`;
                          return { id: Date.now() + Math.random(), title: file.name, fileSize: size, type: "file" as const, url: await readFileAsDataUrl(file) };
                        }));
                        setAttachments(prev => [...prev, ...items]);
                      }}
                    />
                  </label>
                </div>

                {/* ── Section: Personal Details ── */}
                <div className="md:col-span-2 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800/80">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Personal Details</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Core identification details shown on your public profile page.</p>
                </div>

                <InputField
                  label="Birth Date"
                  placeholder="Select your birth date"
                  value={formData.personalDetails.birthDate}
                  onChange={(val) => updatePersonalField("birthDate", val)}
                  type="date"
                />


                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Gender</label>
                  <select
                    value={formData.personalDetails.gender}
                    onChange={(e) => updatePersonalField("gender", e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                  >
                    <option value="">Select gender...</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Non-binary">Non-binary</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>

                <InputField
                  label="Height"
                  placeholder="e.g. 180 cm"
                  value={formData.personalDetails.height}
                  onChange={(val) => updatePersonalField("height", val)}
                />

                <InputField
                  label="Weight"
                  placeholder="e.g. 75 kg"
                  value={formData.personalDetails.weight}
                  onChange={(val) => updatePersonalField("weight", val)}
                />

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Zodiac Sign</label>
                  <select
                    value={formData.personalDetails.zodiacSign}
                    onChange={(e) => updatePersonalField("zodiacSign", e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                  >
                    <option value="">Select Zodiac sign...</option>
                    {["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"].map(sign => (
                      <option key={sign} value={sign}>{sign}</option>
                    ))}
                  </select>
                </div>

                <InputField
                  label="Eye Color"
                  placeholder="e.g. Brown"
                  value={formData.personalDetails.eyeColor}
                  onChange={(val) => updatePersonalField("eyeColor", val)}
                />

                <InputField
                  label="Skin Color"
                  placeholder="e.g. Fair"
                  value={formData.personalDetails.skinColor}
                  onChange={(val) => updatePersonalField("skinColor", val)}
                />

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Marital Status</label>
                  <select
                    value={formData.personalDetails.married}
                    onChange={(e) => updatePersonalField("married", e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                  >
                    <option value="">Select relationship status...</option>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>

                <InputField
                  label="Children"
                  placeholder="e.g. None or 1, 2, etc."
                  value={formData.personalDetails.children}
                  onChange={(val) => updatePersonalField("children", val)}
                />

                {/* ── Custom Field (one only) ── */}
                {customField === null ? (
                  <div className="md:col-span-2">
                    <button
                      type="button"
                      onClick={() => setCustomField({ label: "", value: "" })}
                      className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent flex items-center gap-1.5 transition-all"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                      </svg>
                      Add Custom Field
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <input
                        type="text"
                        placeholder="Field label (e.g. Languages Spoken)"
                        value={customField.label}
                        onChange={(e) => setCustomField(prev => prev && { ...prev, label: e.target.value })}
                        className="flex-1 min-w-0 bg-transparent border-0 border-b border-dashed border-slate-300 dark:border-slate-600 px-0 py-0.5 text-xs font-bold text-slate-600 dark:text-slate-400 placeholder:text-slate-400 placeholder:font-bold focus:outline-none focus:border-primary transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setCustomField(null)}
                        className="ml-2 shrink-0 text-[10px] text-[#e22635] font-bold hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Value"
                      value={customField.value}
                      onChange={(e) => setCustomField(prev => prev && { ...prev, value: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                    />
                  </div>
                )}
              </div>
            )}

            {/* ── Social Media ── */}
            {tab === "social" && (
              <div className="space-y-5">
                <div className="mb-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Social Links</p>
                  <p className="text-xs text-slate-400">Add links to your professional social media profiles and personal website (Optional)</p>
                </div>

                {/* Personal Website */}
                <div className="p-3.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 mb-6">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Profile Website URL</label>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-.778.099-1.533.284-2.253" /></svg>
                    </div>
                    <div className="flex-1">
                      <input
                        type="url"
                        placeholder="https://yourwebsite.com"
                        value={getSocialUrl("Website")}
                        onChange={(e) => updateSocialUrl("Website", e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-3">Social Media URL</label>
                  <div className="space-y-3">
                    {SOCIAL_PLATFORMS.map((platform) => {
                      const icons: Record<string, React.ReactNode> = {
                        Instagram: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" /></svg>,
                        Twitter: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>,
                        LinkedIn: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>,
                        YouTube: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M23.495 6.205a3.007 3.007 0 0 0-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 0 0 .527 6.205a31.247 31.247 0 0 0-.522 5.805 31.247 31.247 0 0 0 .522 5.783 3.007 3.007 0 0 0 2.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 0 0 2.088-2.088 31.247 31.247 0 0 0 .5-5.783 31.247 31.247 0 0 0-.5-5.805zM9.609 15.601V8.408l6.264 3.602z" /></svg>,
                        Vimeo: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M23.977 6.416c-.105 2.338-1.739 5.543-4.894 9.609-3.268 4.247-6.026 6.37-8.29 6.37-1.409 0-2.578-1.294-3.553-3.881L5.322 11.4C4.603 8.816 3.834 7.522 3.01 7.522c-.179 0-.806.378-1.881 1.132L0 7.197a315.065 315.065 0 0 0 3.881-3.459c1.753-1.522 3.067-2.322 3.936-2.447 2.065-.204 3.337 1.219 3.806 4.198.509 3.198.883 5.284 1.093 6.265.609 2.768 1.275 4.148 2.013 4.148.567 0 1.419-.905 2.577-2.707 1.137-1.803 1.743-3.17 1.796-4.09.101-1.538-.45-2.319-1.643-2.319-.586 0-1.19.135-1.809.403 1.204-3.892 3.494-5.789 6.88-5.641 2.498.086 3.704 1.715 3.447 4.859z" /></svg>,
                        Facebook: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>,
                        IMDb: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M14.31 9.588v.005c-.077-.048-1.001-.005-1.001-.005v4.815c1.001 0 1.606.009 1.729-.526.13-.545.098-3.029.098-3.29s-.007-.999-.826-.999zM24 2.4v19.2A2.4 2.4 0 0 1 21.6 24H2.4A2.4 2.4 0 0 1 0 21.6V2.4A2.4 2.4 0 0 1 2.4 0h19.2A2.4 2.4 0 0 1 24 2.4zM6.84 15.74H5.12V8.262H6.84V15.74zm7.175-7.478v7.478h-1.476l-.133-.632c-.717.702-1.53.803-2.484.73V8.262h3.093zm4.655 1.72c.032-1.022-.505-1.72-1.556-1.72h-2.72v7.479h1.683v-2.45l.27.014c.37.018.63.065.73.426l.006.16V15.74h1.587v-1.863c0-.704-.343-1.045-1.038-1.222.649-.272.997-.823.997-1.554l.041-2.12zM17.7 9.902h.94c.41 0 .57.2.57.658v.765c0 .496-.14.73-.57.73h-.94V9.902z" /></svg>,
                        Threads: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4-.8L3 20l1.3-3.9A7.96 7.96 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>,
                        BlueSky: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.5 19H9a5 5 0 11.7-9.95A6 6 0 0121 12a4.5 4.5 0 01-3.5 7z" /></svg>,
                        Reddit: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24"><circle cx="12" cy="14" r="7" /><circle cx="9" cy="14" r="1" fill="currentColor" stroke="none" /><circle cx="15" cy="14" r="1" fill="currentColor" stroke="none" /><path strokeLinecap="round" d="M9 17c1 1 5 1 6 0" /><path strokeLinecap="round" d="M17 8l1.5-2M17 8a2 2 0 100 4" /></svg>,
                        Stage32: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="12" rx="1.5" /><path d="M3 8l3-4h4l-3 4M10 8l3-4h4l-3 4M17 8l2-4h1a1 1 0 011 1v3" /></svg>,
                        Backstage: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 2l2 6h6l-5 4 2 6-5-4-5 4 2-6-5-4h6z" /></svg>,
                        Letterboxd: <svg className="w-4 h-4" viewBox="0 0 24 24"><circle cx="7" cy="12" r="6" fill="#00e054" opacity="0.85" /><circle cx="12" cy="12" r="6" fill="#ff8000" opacity="0.85" /><circle cx="17" cy="12" r="6" fill="#40bcf4" opacity="0.85" /></svg>,
                      };
                      return (
                        <div key={platform} className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400">
                            {icons[platform] ?? null}
                          </div>
                          <div className="flex-1">
                            <input
                              type="url"
                              placeholder={`https://${platform.toLowerCase()}.com/yourprofile`}
                              value={getSocialUrl(platform)}
                              onChange={(e) => updateSocialUrl(platform, e.target.value)}
                              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-400 w-20 shrink-0">{platform}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ── News ── */}
            {tab === "news" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">News</p>
                    <p className="text-xs text-slate-400">Add press news, reviews or feature publications about you and your work (Optional)</p>
                  </div>
                  <button
                    type="button"
                    onClick={addNewsItem}
                    className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent flex items-center gap-1.5 transition-all shrink-0"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    Add News
                  </button>
                </div>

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
                              placeholder="e.g. A Rising Voice in Indie Film"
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
              </div>
            )}

            {/* ── Education ── */}
            {tab === "education" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Education</p>
                    <p className="text-xs text-slate-400">Add your academic qualifications and professional training (Optional)</p>
                  </div>
                  <button
                    type="button"
                    onClick={addEducationItem}
                    className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent flex items-center gap-1.5 transition-all shrink-0"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                    Add Qualification
                  </button>
                </div>
                {educationItems.map((item, idx) => (
                  <div
                    key={idx}
                    draggable
                    onDragStart={() => setDraggedEducationIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleEducationDrop(idx)}
                    onDragEnd={() => setDraggedEducationIndex(null)}
                    className={`glass rounded-lg p-4 space-y-4 relative transition-all border ${draggedEducationIndex === idx
                      ? "opacity-40 border-dashed border-primary bg-primary/5"
                      : "border-slate-200 dark:border-slate-700/80"
                      }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5 text-slate-400 select-none">
                        <div className="cursor-grab active:cursor-grabbing hover:text-accent p-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
                          </svg>
                        </div>
                        <p className="text-xs font-black text-slate-500 uppercase tracking-wider">Education {idx + 1}</p>
                      </div>
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => removeEducationItem(idx)}
                          className="text-[10px] text-[#e22635] font-bold hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Degree / Qualification</label>
                        <input
                          type="text"
                          placeholder="e.g. Master of Fine Arts (MFA)"
                          value={item.degree}
                          onChange={(e) => updateEducationItem(idx, "degree", e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Field of Study</label>
                        <input
                          type="text"
                          placeholder="e.g. Film Directing"
                          value={item.fieldOfStudy || ""}
                          onChange={(e) => updateEducationItem(idx, "fieldOfStudy", e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Institution</label>
                        <input
                          type="text"
                          placeholder="e.g. USC School of Cinematic Arts"
                          value={item.institution}
                          onChange={(e) => updateEducationItem(idx, "institution", e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Years Attended</label>
                        <input
                          type="text"
                          placeholder="e.g. 2018 – 2020"
                          value={item.year}
                          onChange={(e) => updateEducationItem(idx, "year", e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                        />
                      </div>
                    </div>
                  </div>
                ))}
                {educationItems.length > 1 && (
                  <p className="text-[10px] text-slate-400 text-center mt-1">Drag education items to reorder</p>
                )}
                <button
                  type="button"
                  onClick={addEducationItem}
                  className="btn-ghost text-xs px-4 py-2.5 flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                  Add Another Qualification
                </button>
              </div>
            )}

            {/* ── Recognition ── */}
            {tab === "recognition" && (
              <div className="space-y-5">
                <div className="mb-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Recognition</p>
                  <p className="text-xs text-slate-400">List any professional certifications, guild memberships, or other recognitions (Optional)</p>
                </div>
                {accreditationItems.map((item, idx) => (
                  <div
                    key={idx}
                    draggable={accreditationItems.length > 1}
                    onDragStart={() => setDraggedAccreditationIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleAccreditationDrop(idx)}
                    onDragEnd={() => setDraggedAccreditationIndex(null)}
                    className={`glass rounded-lg p-4 space-y-4 relative transition-all border ${draggedAccreditationIndex === idx
                      ? "opacity-40 border-dashed border-primary bg-primary/5"
                      : "border-slate-200 dark:border-slate-700/80"
                      }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5 text-slate-400 select-none">
                        {accreditationItems.length > 1 && (
                          <div className="cursor-grab active:cursor-grabbing hover:text-accent p-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
                            </svg>
                          </div>
                        )}
                        <p className="text-xs font-black text-slate-500 uppercase tracking-wider">Recognition {idx + 1}</p>
                      </div>
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => removeAccreditationItem(idx)}
                          className="text-[10px] text-[#e22635] font-bold hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Recognition Title</label>
                        <input
                          type="text"
                          placeholder="e.g. IDA Filmmaker Certification"
                          value={item.title}
                          onChange={(e) => updateAccreditationItem(idx, "title", e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Organization / Body</label>
                        <input
                          type="text"
                          placeholder="e.g. Directors Guild of America"
                          value={item.organization}
                          onChange={(e) => updateAccreditationItem(idx, "organization", e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Date / Year <span className="font-normal text-slate-400">(Optional)</span></label>
                        <input
                          type="text"
                          placeholder="e.g. 2026"
                          value={item.date || ""}
                          onChange={(e) => updateAccreditationItem(idx, "date", e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Country <span className="font-normal text-slate-400">(Optional)</span></label>
                        <input
                          type="text"
                          placeholder="e.g. United States"
                          value={item.country || ""}
                          onChange={(e) => updateAccreditationItem(idx, "country", e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Description <span className="font-normal text-slate-400">(Optional)</span></label>
                        <textarea
                          rows={2}
                          placeholder="Brief details about this recognition..."
                          value={item.description || ""}
                          onChange={(e) => updateAccreditationItem(idx, "description", e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all resize-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
                {accreditationItems.length > 1 && (
                  <p className="text-[10px] text-slate-400 text-center mt-1">Drag items to reorder</p>
                )}
                <button
                  type="button"
                  onClick={addAccreditationItem}
                  className="btn-ghost text-xs px-4 py-2.5 flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                  Add Another Recognition
                </button>
              </div>
            )}

            {/* ── Contact & Privacy ── */}
            {tab === "contact" && (
              <div className="space-y-6">
                <div className="mb-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact Details</p>
                  <p className="text-xs text-slate-400">Set who can see each contact detail using the visibility control beside its label — <span className="font-bold text-[#1cac78]">Public</span> (anyone), <span className="font-bold text-amber-500">Festivals</span> (verified organisers only) or <span className="font-bold text-[#e22635]">Private</span> (only you).</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {contactField({ fieldKey: "email", label: "Email Address", placeholder: "your@email.com", value: user?.email || "", onChange: () => { }, type: "email", hint: "Used for login and notifications.", disabled: true })}
                  {contactField({ fieldKey: "phone", label: "Phone Number", placeholder: "+1 (555) 000-0000", value: formData.phone, onChange: (val) => updateField("phone", val), type: "tel" })}
                  {contactField({ fieldKey: "company", label: "Company / Production House", placeholder: "e.g. Lisbon Indie Film Production", value: formData.companyName, onChange: (val) => updateField("companyName", val) })}
                  {contactField({ fieldKey: "registration", label: "Company Registration Number (Optional)", placeholder: "Trade License / SSN / CIF / EIN / ITIN", value: formData.companyRegistrationNumber, onChange: (val) => updateField("companyRegistrationNumber", val), hint: "Optional. Your company / tax identifier." })}
                  {contactField({ fieldKey: "address", label: "Full Mailing Address", placeholder: "123 Main Street, Suite 4, City, State, ZIP, Country", value: formData.address, onChange: (val) => updateField("address", val), className: "md:col-span-2" })}
                  {contactField({ fieldKey: "postalCode", label: "Postal / ZIP Code", placeholder: "e.g. 94103", value: formData.postalCode, onChange: (val) => updateField("postalCode", val) })}

                </div>

                {/* Privacy toggles */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
                  <p className="text-xs font-black text-slate-500 uppercase tracking-wider mb-4">Privacy Settings</p>
                  <div className="space-y-4">
                    {[
                      { label: "Allow festival organisers to contact me directly", hint: "Enables the Contact button on your profile page." },
                    ].map((toggle) => (
                      <div key={toggle.label} className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-bold text-slate-800 dark:text-white">{toggle.label}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{toggle.hint}</p>
                        </div>
                        <label className="relative shrink-0 inline-flex items-center cursor-pointer mt-0.5">
                          <input type="checkbox" defaultChecked className="sr-only peer" />
                          <div className="w-10 h-5.5 bg-slate-200 dark:bg-slate-700 peer-checked:bg-primary rounded-full transition-all peer-focus:ring-2 peer-focus:ring-primary/20" />
                          <div className="absolute left-0.5 top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-all peer-checked:translate-x-4.5" />
                        </label>
                      </div>
                    ))}

                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-slate-800 dark:text-white">Show Track Record on my profile</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Turn off to hide the Track Record section (awards, selections, festival history) from your public profile.</p>
                      </div>
                      <label className="relative shrink-0 inline-flex items-center cursor-pointer mt-0.5">
                        <input
                          type="checkbox"
                          checked={showTrackRecord}
                          onChange={(e) => setShowTrackRecord(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-10 h-5.5 bg-slate-200 dark:bg-slate-700 peer-checked:bg-primary rounded-full transition-all peer-focus:ring-2 peer-focus:ring-primary/20" />
                        <div className="absolute left-0.5 top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-all peer-checked:translate-x-4.5" />
                      </label>
                    </div>

                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-slate-800 dark:text-white">Show awards and prizes on my profile</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Turn off to hide the Awards & Prizes section from your public profile.</p>
                      </div>
                      <label className="relative shrink-0 inline-flex items-center cursor-pointer mt-0.5">
                        <input
                          type="checkbox"
                          checked={showAwards}
                          onChange={(e) => setShowAwards(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-10 h-5.5 bg-slate-200 dark:bg-slate-700 peer-checked:bg-primary rounded-full transition-all peer-focus:ring-2 peer-focus:ring-primary/20" />
                        <div className="absolute left-0.5 top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-all peer-checked:translate-x-4.5" />
                      </label>
                    </div>
                  </div>
                </div>


              </div>
            )}

            {/* ── Media Upload ── */}
            {tab === "media" && (
              <div className="space-y-8">
                <div className="mb-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Media Upload</p>
                  <p className="text-xs text-slate-400">Upload photos for your public profile gallery. Add via direct upload or by pasting a link.</p>
                </div>

                {/* Profile Photo */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">Profile Photo</p>

                  {/* Current Preview (if exists) */}
                  {profileImage && (
                    <div className="flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 mb-3">
                      <img src={profileImage} alt="Profile" className="w-10 h-10 rounded-md object-cover shrink-0 border border-slate-200 dark:border-slate-700" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{profileImage.startsWith('data:') ? 'Uploaded profile photo' : profileImage}</p>
                        <p className="text-[10px] text-slate-400">{profileImage.startsWith('data:') ? 'Uploaded file' : 'External link'}</p>
                      </div>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-full shrink-0 ${profileImage.startsWith('data:') ? 'bg-[#1cac78]/10 text-[#1cac78]' : 'bg-primary/10 text-accent'}`}>
                        {profileImage.startsWith('data:') ? 'FILE' : 'LINK'}
                      </span>
                      <button type="button" onClick={() => setProfileImage("")} className="p-1.5 text-slate-300 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all shrink-0">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div className="relative">
                      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                      <input
                        type="url"
                        placeholder="Paste profile image URL (https://...)"
                        value={profileImage.startsWith("data:") ? "" : profileImage}
                        onChange={(e) => setProfileImage(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or</span>
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                    </div>
                    <label className="block cursor-pointer">
                      <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-4 text-center hover:border-primary/50 hover:bg-primary/2 transition-all group">
                        <svg className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1 group-hover:text-accent/40 transition-colors" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                        <p className="text-xs font-bold text-slate-500">Click to upload profile photo</p>
                        <ImageSpecHint spec={IMAGE_SPECS.avatar} />
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const sizeError = checkImageFile(file, IMAGE_SPECS.avatar);
                          if (sizeError) {
                            setProfileImageError(sizeError);
                            e.target.value = "";
                            return;
                          }
                          setProfileImageError("");
                          setProfileImage(await readFileAsDataUrl(file));
                        }}
                      />
                    </label>
                    {profileImageError && <p className="text-[11px] text-red-500">{profileImageError}</p>}
                  </div>
                </div>

                {/* Banner Image */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">Banner Image</p>

                  {/* Current Preview (if exists) */}
                  {bannerImage && (
                    <div className="flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 mb-3">
                      <img src={bannerImage} alt="Banner" className="w-20 h-10 rounded-md object-cover shrink-0 border border-slate-200 dark:border-slate-700" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{bannerImage.startsWith('data:') ? 'Uploaded banner image' : bannerImage}</p>
                        <p className="text-[10px] text-slate-400">{bannerImage.startsWith('data:') ? 'Uploaded file' : 'External link'}</p>
                      </div>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-full shrink-0 ${bannerImage.startsWith('data:') ? 'bg-[#1cac78]/10 text-[#1cac78]' : 'bg-primary/10 text-accent'}`}>
                        {bannerImage.startsWith('data:') ? 'FILE' : 'LINK'}
                      </span>
                      <button type="button" onClick={() => setBannerImage("")} className="p-1.5 text-slate-300 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all shrink-0">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div className="relative">
                      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                      <input
                        type="url"
                        placeholder="Paste banner image URL (https://...)"
                        value={bannerImage.startsWith("data:") ? "" : bannerImage}
                        onChange={(e) => setBannerImage(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or</span>
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                    </div>
                    <label className="block cursor-pointer">
                      <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-4 text-center hover:border-primary/50 hover:bg-primary/2 transition-all group">
                        <svg className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1 group-hover:text-accent/40 transition-colors" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                        <p className="text-xs font-bold text-slate-500">Click to upload banner image</p>
                        <ImageSpecHint spec={IMAGE_SPECS.banner} />
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const sizeError = checkImageFile(file, IMAGE_SPECS.banner);
                          if (sizeError) {
                            setBannerImageError(sizeError);
                            e.target.value = "";
                            return;
                          }
                          setBannerImageError("");
                          setBannerImage(await readFileAsDataUrl(file));
                        }}
                      />
                    </label>
                    {bannerImageError && <p className="text-[11px] text-red-500">{bannerImageError}</p>}
                  </div>
                </div>

                <GalleryMediaSection
                  title="Gallery Images"
                  fileAccept="image/*"
                  uploadLabel="Click to upload photos"
                  linkPlaceholder="Paste an image URL..."
                  items={photos}
                  isImage={true}
                  onAddLink={(url) => setPhotos(prev => [...prev, url])}
                  onAddFiles={async (files) => {
                    const dataUrls = await Promise.all(files.map(readFileAsDataUrl));
                    setPhotos(prev => [...prev, ...dataUrls]);
                  }}
                  onRemove={(i) => setPhotos(prev => prev.filter((_, idx) => idx !== i))}
                  onReorder={(from, to) => setPhotos(prev => {
                    const next = [...prev];
                    const [moved] = next.splice(from, 1);
                    next.splice(to, 0, moved);
                    return next;
                  })}
                />
              </div>
            )}

            {/* ── Publish ── */}
            {tab === "publish" && (
              <div className="space-y-7">
                {/* Profile Page URL */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Profile Page URL</p>
                  {usernameChangedOnce ? (
                    <>
                      <p className="text-xs text-slate-400 mb-3">You&apos;ve already used your one free URL change. Further changes require administrator review and approval before they go live.</p>
                      <div className="flex rounded-lg shadow-sm max-w-md mb-2">
                        <span className="inline-flex items-center px-3.5 rounded-l-lg border border-r-0 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-bold">
                          boxofficezone.com/creators/
                        </span>
                        <input
                          type="text"
                          disabled={!!pendingRequest}
                          value={tempProfileUrl}
                          onChange={e => setTempProfileUrl(e.target.value)}
                          className="flex-1 min-w-0 block w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-r-lg text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                        />
                      </div>
                      {tempProfileUrl && (
                        <p className="text-[10px] text-slate-400 mt-1">
                          Preview: <span className="font-semibold text-accent underline font-mono">boxofficezone.com/creators/{tempProfileUrl.trim()}</span>
                        </p>
                      )}

                      {urlChangeError && <p className="text-[11px] text-red-500 mt-1">{urlChangeError}</p>}

                      {/* Pending Approval Notice */}
                      {pendingRequest && (
                        <div className="mt-3 max-w-md p-3 bg-amber-500/10 dark:bg-amber-500/5 border border-amber-500/20 rounded-lg space-y-2">
                          <div className="flex items-start gap-2">
                            <svg className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <div className="text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                              <span className="font-bold text-amber-600 dark:text-amber-500 block">URL Change Request Pending</span>
                              Waiting for admin to approve change to <code className="font-bold text-slate-700 dark:text-slate-300">{pendingRequest}</code>.
                            </div>
                          </div>
                          <button
                            onClick={cancelUsernameChange}
                            disabled={urlChangeBusy}
                            className="text-[10px] font-bold text-[#e22635] hover:underline text-left block disabled:opacity-50"
                          >
                            Cancel Change Request
                          </button>
                        </div>
                      )}

                      {/* Request Change Button */}
                      {!pendingRequest && tempProfileUrl !== profileUrl && (
                        <button
                          onClick={() => { if (tempProfileUrl.trim()) submitUsernameChange(tempProfileUrl.trim()); }}
                          disabled={urlChangeBusy}
                          className="mt-3 max-w-md w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-500/90 text-white text-xs font-bold transition-all shadow-xs disabled:opacity-50"
                        >
                          {urlChangeBusy ? "Submitting…" : "Request Change"}
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-slate-400 mb-3">You can change your profile URL <strong>one time</strong> for free — after that, further changes need admin approval. Check availability before saving.</p>
                      <div className="flex rounded-lg shadow-sm max-w-md mb-2">
                        <span className="inline-flex items-center px-3.5 rounded-l-lg border border-r-0 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-bold">
                          boxofficezone.com/creators/
                        </span>
                        <input
                          type="text"
                          value={tempProfileUrl}
                          onChange={e => { setTempProfileUrl(e.target.value); setUsernameCheck(null); }}
                          className="flex-1 min-w-0 block w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-r-lg text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                        />
                      </div>

                      {tempProfileUrl !== profileUrl && (
                        <button
                          type="button"
                          onClick={() => checkUsernameAvailability(tempProfileUrl)}
                          disabled={!tempProfileUrl.trim() || usernameCheck?.checking}
                          className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent disabled:opacity-50 transition-all"
                        >
                          {usernameCheck?.checking ? "Checking…" : "Check Availability"}
                        </button>
                      )}

                      {usernameCheck && usernameCheck.checkedValue === tempProfileUrl.trim() && !usernameCheck.checking && (
                        usernameCheck.available ? (
                          <p className="text-[11px] font-bold text-[#1cac78] mt-2 flex items-center gap-1.5">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                            Available — save to confirm this URL.
                          </p>
                        ) : (
                          <div className="mt-2">
                            <p className="text-[11px] font-bold text-[#e22635]">That URL is already taken. Try one of these:</p>
                            <div className="flex flex-wrap gap-2 mt-1.5">
                              {usernameCheck.suggestions.map(s => (
                                <button
                                  key={s}
                                  type="button"
                                  onClick={() => { setTempProfileUrl(s); checkUsernameAvailability(s); }}
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:border-primary/50 hover:text-accent transition-all"
                                >
                                  {s}
                                </button>
                              ))}
                            </div>
                          </div>
                        )
                      )}

                      {tempProfileUrl && (
                        <p className="text-[10px] text-slate-400 mt-2">
                          Preview: <span className="font-semibold text-accent underline font-mono">boxofficezone.com/creators/{tempProfileUrl.trim()}</span>
                        </p>
                      )}

                      {urlChangeError && <p className="text-[11px] text-red-500 mt-2">{urlChangeError}</p>}

                      {tempProfileUrl.trim() && tempProfileUrl !== profileUrl && (
                        <button
                          type="button"
                          onClick={() => submitUsernameChange(tempProfileUrl.trim())}
                          disabled={urlChangeBusy || (usernameCheck?.checkedValue === tempProfileUrl.trim() && !usernameCheck.available)}
                          className="mt-3 max-w-md w-full py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-bold transition-all shadow-xs disabled:opacity-50"
                        >
                          {urlChangeBusy ? "Saving…" : "Save URL"}
                        </button>
                      )}
                    </>
                  )}
                </div>

                {/* Profile Visibility */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Profile Visibility</p>
                    {verificationStatus !== "unverified" && (
                      <button
                        onClick={() => setShowVerificationModal(true)}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border transition-all ${verificationStatus === "verified"
                          ? "text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/15"
                          : verificationStatus === "rejected"
                            ? "text-[#e22635] border-[#e22635]/30 bg-[#e22635]/10 hover:bg-[#e22635]/15"
                            : "text-amber-600 dark:text-amber-400 border-amber-400/30 bg-amber-400/10 hover:bg-amber-400/15"
                          }`}
                      >
                        {verificationStatus === "verified" ? "Verified ✓" : verificationStatus === "rejected" ? "Verification Rejected" : "Verification: In Progress"}
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mb-3">
                    Control how your profile appears in the creator directory. New profiles start Private — verification is required to go Public or Festival-only.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {([
                      { value: "all", label: "Everyone", desc: "Anyone on the internet can find and view your public profile.", color: "text-[#1cac78]" },
                      { value: "festival", label: "Festivals", desc: "Only verified festival organisers can view your profile.", color: "text-[#f59e0b]" },
                      { value: "private", label: "Private", desc: "Your profile is hidden — only you can see it.", color: "text-[#e22635]" },
                    ] as const).map(opt => {
                      const active = profileVisibility === opt.value;
                      const locked = opt.value !== "private" && verificationStatus !== "verified";
                      return (
                        <div
                          key={opt.value}
                          onClick={() => handleVisibilitySelect(opt.value)}
                          className={`relative p-3.5 rounded-lg border-2 text-center cursor-pointer hover:border-primary/40 hover:bg-primary/3 transition-all ${active ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700"}`}
                        >
                          {locked && (
                            <svg className="w-3 h-3 text-slate-400 absolute top-2 right-2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                          )}
                          <p className={`text-xs font-black mb-1.5 ${opt.color}`}>{opt.label}</p>
                          <p className="text-[10px] text-slate-400 leading-snug">{locked ? "Requires profile verification" : opt.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {showVerificationModal && (
          <VerificationModal
            state={verification}
            onClose={() => setShowVerificationModal(false)}
            onSubmitted={loadVerification}
          />
        )}

        {/* Bottom save bar */}
        <div className="flex justify-end mt-8 pt-5 border-t border-slate-100 dark:border-slate-800">
          <div className="flex gap-3">
            <button className="btn-ghost text-sm px-5 py-2.5">Discard Changes</button>
            <button
              onClick={handleSave}
              className={`btn-red text-sm px-6 py-2.5 flex items-center gap-2 transition-all ${saved ? "bg-[#1cac78]" : ""}`}
            >
              {saved ? (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  Saved
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


export default EditProfilePanel;
