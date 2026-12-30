"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useProjectTaxonomy } from "@/lib/useProjectTaxonomy";
import { uploadMediaFile } from "@/lib/uploadVideo";
import { imageMaxMB } from "@/lib/image-upload";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/projectDetail";

// Crisp custom SVG icons matching the site branding
const SVGIcon = {
  Clapboard: ({ className = "w-5 h-5" }) => (
    <svg className={className} width={20} height={20} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M4 18V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" />
      <path d="m4 6 4 4M20 6l-4 4M12 6l-4 4M16 6l-4 4M8 6l-4 4" />
    </svg>
  ),
  Mail: ({ className = "w-5 h-5" }) => (
    <svg className={className} width={20} height={20} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  ),
  User: ({ className = "w-5 h-5" }) => (
    <svg className={className} width={20} height={20} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
    </svg>
  ),
  Upload: ({ className = "w-10 h-10" }) => (
    <svg className={className} width={40} height={40} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5h10.5a2.25 2.25 0 0 0 2.25-2.25V13.5a2.25 2.25 0 0 0-2.25-2.25h-.75M16.5 7.5c0-1.8-1.5-3-3.25-3h-2.5C9 4.5 7.5 5.7 7.5 7.5v2.25" />
    </svg>
  ),
  Check: ({ className = "w-5 h-5" }) => (
    <svg className={className} width={20} height={20} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Lock: ({ className = "w-4 h-4" }) => (
    <svg className={className} width={16} height={16} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  Alert: ({ className = "w-5 h-5" }) => (
    <svg className={className} width={20} height={20} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),
  ArrowRight: ({ className = "w-4 h-4" }) => (
    <svg className={className} width={16} height={16} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  ),
  Loader: ({ className = "w-5 h-5" }) => (
    <svg className={className} width={20} height={20} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" strokeDasharray="32" opacity="0.25" />
      <path d="M12 2v4M12 18v4M4 12H2M22 12h-4" />
    </svg>
  ),
  Trash: ({ className = "w-5 h-5" }) => (
    <svg className={className} width={20} height={20} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  )
};

const MAX_FILE_MB = 500;
const MAX_IMAGE_MB = imageMaxMB();

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

type SlugStatus = "idle" | "checking" | "available" | "taken";

export default function UploadProjectClient() {
  const t = usePageDict(pageDictionaries).upload;
  const { projectTypes: PROJECT_TYPES } = useProjectTaxonomy();
  const [step, setStep] = useState(1);
  const [slugSynced, setSlugSynced] = useState(false);

  // Form Fields State
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [language, setLanguage] = useState("English");
  const [country, setCountry] = useState("United States");

  // File/URL Upload Method and State
  const [uploadMethod, setUploadMethod] = useState<"file" | "url">("file");
  const [projectUrl, setProjectUrl] = useState("");

  // File Upload State — a real upload, no simulation
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [videoLink, setVideoLink] = useState("");
  const [videoClaimToken, setVideoClaimToken] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadPhase, setUploadPhase] = useState<"reading" | "uploading" | "done">("reading");
  const [fileError, setFileError] = useState("");

  // Creator Credentials
  const [creatorName, setCreatorName] = useState("");
  const [gmail, setGmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpVal, setOtpVal] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  // Complete Profile
  const [city, setCity] = useState("");
  const [projectSlug, setProjectSlug] = useState("");
  const [slugStatus, setSlugStatus] = useState<SlugStatus>("idle");
  const [slugSuggestion, setSlugSuggestion] = useState("");
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Real result returned by the server once the account + draft project exist
  const [result, setResult] = useState<{ creatorUsername: string; projectSlug: string; emailSent: boolean } | null>(null);

  // The profile username preview always follows the creator's name — it's
  // read-only in the UI, so there's nothing to "un-sync" from.
  const customUsername = slugify(creatorName);

  // Seed the project URL from the title until the admin edits it directly
  useEffect(() => {
    if (!title || slugSynced) return;
    const t = setTimeout(() => setProjectSlug(slugify(title)), 0);
    return () => clearTimeout(t);
  }, [title, slugSynced]);

  // Live-check the project URL's availability as it changes
  useEffect(() => {
    if (!projectSlug) {
      const t = setTimeout(() => setSlugStatus("idle"), 0);
      return () => clearTimeout(t);
    }
    const idleTimer = setTimeout(() => setSlugStatus("checking"), 0);
    const t = setTimeout(() => {
      fetch(`/api/v1/public/check-project-slug?slug=${encodeURIComponent(projectSlug)}`)
        .then((r) => r.json())
        .then((json) => {
          if (json?.data?.available) {
            setSlugStatus("available");
            setSlugSuggestion("");
          } else {
            setSlugStatus("taken");
            setSlugSuggestion(json?.data?.suggestion || "");
          }
        })
        .catch(() => setSlugStatus("idle"));
    }, 450);
    return () => {
      clearTimeout(idleTimer);
      clearTimeout(t);
    };
  }, [projectSlug]);

  // Handle countdown timer for OTP
  useEffect(() => {
    if (resendTimer > 0) {
      const interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [resendTimer]);

  // Best-effort — removes an already-uploaded video so replacing/canceling
  // a selection doesn't leave an orphaned file behind.
  const deleteUploadedVideo = (link: string) => {
    if (!link) return;
    fetch("/api/v1/public/quick-project/video-upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ link, claimToken: videoClaimToken }),
    }).catch(() => {});
  };

  // Uploads the file — the resulting link is what actually gets saved as the
  // project's media URL, same as if the creator had pasted a link directly.
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileError("");
    const isImage = file.type.startsWith("image/");
    const maxMB = isImage ? MAX_IMAGE_MB : MAX_FILE_MB;
    if (file.size > maxMB * 1024 * 1024) {
      setFileError(t.step1.fileTooLarge.replace("{max}", String(maxMB)));
      return;
    }
    if (videoLink) deleteUploadedVideo(videoLink);
    setSelectedFile(file);
    setVideoLink("");
    setUploading(true);
    setUploadPhase("reading");
    setUploadProgress(0);

    setUploadPhase("uploading");
    uploadMediaFile("/api/v1/public/quick-project/video-upload", file, setUploadProgress)
      .then(({ link, claimToken }) => {
        setVideoLink(link);
        setVideoClaimToken(claimToken ?? "");
        setUploadPhase("done");
      })
      .catch((err) => {
        setFileError(err instanceof Error ? err.message : t.step1.couldNotUpload);
        setSelectedFile(null);
      })
      .finally(() => setUploading(false));
  };

  const cancelUpload = () => {
    if (videoLink) deleteUploadedVideo(videoLink);
    setSelectedFile(null);
    setVideoLink("");
    setUploadProgress(0);
    setUploading(false);
    setUploadPhase("reading");
    setFileError("");
  };

  // Send a real 6-digit email verification code (also checks the email
  // isn't already registered, since a duplicate can't proceed anyway)
  const sendVerificationCode = async () => {
    if (!gmail || !gmail.includes("@") || otpLoading) return;
    setOtpLoading(true);
    setOtpError("");
    try {
      const res = await fetch("/api/v1/public/project-otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: gmail.trim() }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setOtpError(json?.error?.message || t.step2.couldNotSendCode);
        return;
      }
      setOtpSent(true);
      setOtpVal("");
      setResendTimer(30);
    } catch {
      setOtpError(t.step2.couldNotSendCode);
    } finally {
      setOtpLoading(false);
    }
  };

  // Verify the real OTP against the server
  const checkOtpCode = async () => {
    if (otpLoading || otpVerified || otpVal.length !== 6) return;
    setOtpLoading(true);
    setOtpError("");
    try {
      const res = await fetch("/api/v1/public/project-otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: gmail.trim(), otp: otpVal }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setOtpError(json?.error?.message || t.step2.invalidCode);
        return;
      }
      setOtpVerified(true);
      setOtpVal("");
      setStep(3);
    } catch {
      setOtpError(t.step2.verifyError);
    } finally {
      setOtpLoading(false);
    }
  };

  const acceptSlugSuggestion = () => {
    if (!slugSuggestion) return;
    setSlugSynced(true);
    setProjectSlug(slugSuggestion);
  };

  // Create the real account + draft project from everything gathered so far
  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLoading || slugStatus !== "available") return;
    setSubmitLoading(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/v1/public/quick-project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          projectType: category,
          language: language.trim(),
          synopsis: synopsis.trim(),
          mediaMethod: uploadMethod,
          mediaUrl: uploadMethod === "file" ? videoLink : projectUrl.trim(),
          mediaClaimToken: uploadMethod === "file" ? videoClaimToken : undefined,
          name: creatorName.trim(),
          email: gmail.trim(),
          city: city.trim(),
          country: country.trim(),
          slug: projectSlug,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        if (json?.error?.code === "VERIFICATION_REQUIRED") {
          setOtpVerified(false);
          setOtpSent(false);
          setOtpVal("");
          setOtpError(json.error.message);
          setResendTimer(0);
          setStep(2);
          return;
        }
        if (json?.error?.code === "SLUG_TAKEN") {
          setSlugStatus("taken");
          setSlugSuggestion(json.error.suggestion || "");
        }
        setSubmitError(json?.error?.message || t.step3.submitError);
        return;
      }
      setResult(json.data);
      setStep(4);
    } catch {
      setSubmitError(t.step3.submitError);
    } finally {
      setSubmitLoading(false);
    }
  };

  const isStep1Valid =
    title &&
    category &&
    (uploadMethod === "file"
      ? selectedFile && !uploading && !!videoLink
      : projectUrl.trim().length > 0);
  const isStep2Valid = creatorName && gmail && otpVerified;
  const isStep3Valid = city.trim() && country.trim() && slugStatus === "available" && !submitLoading;

  return (
    <div className="order-page relative min-h-screen py-24 flex flex-col justify-center bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white transition-colors duration-300">

      {/* Decorative Blur Orbs */}
      <div className="absolute top-24 left-1/4 w-[500px] h-[500px] bg-primary/5 dark:bg-primary/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-24 right-1/4 w-[400px] h-[400px] bg-[#1cac78]/5 dark:bg-[#1cac78]/8 rounded-full blur-[100px] pointer-events-none" />

      <div className="relative z-10 max-w-2xl w-full mx-auto px-6">

        {/* Title Block */}
        <div className="text-center mb-10">
          <h1 className="font-serif text-3xl md:text-5xl font-bold tracking-tight mb-3">
            {t.heroTitlePrefix}{" "}
            <span className="bg-gradient-to-r from-primary to-[#1cac78] bg-clip-text text-transparent">
              {t.heroTitleHighlight}
            </span>
          </h1>
          <p className="text-slate-500 dark:text-white/45 text-sm md:text-base leading-relaxed max-w-md mx-auto">
            {t.heroSubtitle}
          </p>
        </div>

        {/* Dynamic Multi-Step Progress Tracker */}
        {step < 4 && (
          <div className="flex items-center justify-between mb-8 max-w-md mx-auto relative px-1">
            {/* Connection bar wrapper (starts at center of first icon, ends at center of last icon) */}
            <div className="absolute top-1/3 left-6 right-10 h-[2px] -translate-y-1/2 z-0">
              {/* Background connection bar */}
              <div className="w-full h-full bg-slate-200 dark:bg-slate-800 rounded-full" />
              {/* Animated Active connection bar */}
              <div
                className="absolute top-0 left-0 h-full bg-gradient-to-r from-primary to-[#1cac78] rounded-full transition-all duration-500 ease-in-out"
                style={{ width: `${((step - 1) / 2) * 100}%` }}
              />
            </div>

            {[
              { num: 1, label: t.steps.projectInfo, Icon: SVGIcon.Clapboard },
              { num: 2, label: t.steps.contactDetails, Icon: SVGIcon.Mail },
              { num: 3, label: t.steps.completeProfile, Icon: SVGIcon.User }
            ].map((s) => {
              const active = step >= s.num;
              const current = step === s.num;
              const Icon = s.Icon;

              return (
                <div key={s.num} className="relative z-10 flex flex-col items-center">
                  <motion.div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 ${current
                      ? "bg-primary text-white border-primary shadow-[0_0_15px_rgba(1,119,207,0.4)]"
                      : active
                        ? "bg-[#1cac78] text-white border-[#1cac78]"
                        : "bg-white dark:bg-slate-900 text-slate-400 dark:text-white/30 border-slate-200 dark:border-slate-800"
                      }`}
                    animate={current ? { scale: [1, 1.1, 1] } : {}}
                    transition={{ repeat: Infinity, duration: 2, repeatType: "reverse" }}
                  >
                    {active && step > s.num ? <SVGIcon.Check className="w-5 h-5 text-white" /> : <Icon className="w-5 h-5" />}
                  </motion.div>
                  <span className={`text-[10px] font-semibold uppercase tracking-wider mt-2.5 transition-colors ${current
                    ? "text-accent"
                    : active
                      ? "text-[#1cac78]"
                      : "text-slate-400 dark:text-white/20"
                    }`}>
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Form Container */}
        <div className="glass border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-950/60 rounded-lg shadow-xl p-8 relative overflow-hidden backdrop-blur-xl transition-all duration-300">

          <AnimatePresence mode="wait">

            {/* STEP 1: PROJECT DETAILS */}
            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <div>
                  <h2 className="text-lg font-bold flex items-center gap-2 mb-1">
                    <SVGIcon.Clapboard className="text-accent" />
                    {t.step1.heading}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-white/40">
                    {t.step1.subheading}
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Title Field */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-white/40 mb-1.5">{t.step1.titleLabel}</label>
                    <input
                      type="text"
                      required
                      placeholder={t.step1.titlePlaceholder}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>

                  {/* Category & Language Row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-white/40 mb-1.5">{t.step1.typeLabel}</label>
                      <div className="relative">
                        <select
                          required
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full appearance-none bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-4 pr-10 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all font-medium cursor-pointer"
                        >
                          <option value="" disabled>{t.step1.typePlaceholder}</option>
                          {PROJECT_TYPES.map((cat) => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 dark:text-white/35">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <polyline points="6 9 12 15 18 9" />
                          </svg>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-white/40 mb-1.5">{t.step1.languageLabel}</label>
                      <input
                        type="text"
                        placeholder={t.step1.languagePlaceholder}
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all font-medium"
                      />
                    </div>
                  </div>

                  {/* Media / Link Source selector */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-white/40 mb-2">{t.step1.mediaLabel}</label>

                    <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-lg gap-1 mb-4 border border-slate-200/50 dark:border-slate-800/50 max-w-sm">
                      <button
                        type="button"
                        onClick={() => setUploadMethod("file")}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-md transition-all cursor-pointer ${uploadMethod === "file"
                          ? "bg-white dark:bg-slate-800 text-accent shadow-sm"
                          : "text-slate-500 dark:text-white/40 hover:text-slate-700 dark:hover:text-white/60"
                          }`}
                      >
                        <SVGIcon.Upload className="w-3.5 h-3.5" />
                        {t.step1.uploadFileTab}
                      </button>
                      <button
                        type="button"
                        onClick={() => setUploadMethod("url")}
                        className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-md transition-all cursor-pointer ${uploadMethod === "url"
                          ? "bg-white dark:bg-slate-800 text-accent shadow-sm"
                          : "text-slate-500 dark:text-white/40 hover:text-slate-700 dark:hover:text-white/60"
                          }`}
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" />
                        </svg>
                        {t.step1.pasteUrlTab}
                      </button>
                    </div>

                    {uploadMethod === "file" ? (
                      <div>
                        {!selectedFile ? (
                          <label className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-lg p-8 flex flex-col items-center justify-center text-center cursor-pointer hover:border-primary/50 bg-white/30 dark:bg-slate-900/10 hover:bg-primary/5 transition-all group duration-300">
                            <input type="file" accept="video/*,image/*" className="hidden" onChange={handleFileChange} />
                            <SVGIcon.Upload className="text-slate-400 dark:text-white/20 group-hover:text-accent group-hover:scale-110 transition-all duration-300 mb-3" />
                            <span className="text-sm font-semibold mb-1 group-hover:text-slate-800 dark:group-hover:text-white transition-colors">{t.step1.dropzoneTitle}</span>
                            <span className="text-xs text-slate-400 dark:text-white/20">{t.step1.dropzoneHint.replace("{max}", String(MAX_FILE_MB))}</span>
                          </label>
                        ) : (
                          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-primary/10 dark:bg-primary/20 flex items-center justify-center text-accent">
                                  <SVGIcon.Clapboard className="w-5 h-5" />
                                </div>
                                <div className="text-left">
                                  <div className="text-sm font-bold truncate max-w-xs">{selectedFile.name}</div>
                                  <div className="text-[11px] text-slate-400 dark:text-white/20">
                                    {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB • {uploadPhase === "reading" ? t.step1.readingFile : uploadPhase === "uploading" ? t.step1.uploadingFile : t.step1.readyFile}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={cancelUpload}
                                className="p-2 hover:bg-red/10 hover:text-red rounded-lg text-slate-400 dark:text-white/30 transition-colors cursor-pointer"
                              >
                                <SVGIcon.Trash className="w-4 h-4" />
                              </button>
                            </div>

                            {/* Real progress for both the local file read and the upload itself */}
                            <div className="space-y-1.5">
                              <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden relative">
                                <motion.div
                                  className="h-full bg-gradient-to-r from-primary to-[#1cac78]"
                                  initial={{ width: 0 }}
                                  animate={{ width: uploadPhase === "done" ? "100%" : `${uploadProgress}%` }}
                                  transition={{ ease: "easeInOut" }}
                                />
                              </div>
                              <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 dark:text-white/35">
                                <span>
                                  {uploadPhase === "reading"
                                    ? t.step1.readPercent.replace("{pct}", String(uploadProgress))
                                    : uploadPhase === "uploading"
                                      ? (uploadProgress < 100 ? t.step1.uploadingPercent.replace("{pct}", String(uploadProgress)) : t.step1.processing)
                                      : t.step1.uploaded}
                                </span>
                                {uploadPhase === "done" && (
                                  <span className="text-[#1cac78] flex items-center gap-1">
                                    <SVGIcon.Check className="w-3 h-3 stroke-[3]" />
                                    {t.step1.readyToSubmit}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                        {fileError && (
                          <p className="text-[11px] font-bold text-red flex items-center gap-1 mt-2">
                            <SVGIcon.Alert className="w-3.5 h-3.5 shrink-0" />
                            {fileError}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="relative flex items-center">
                          <div className="absolute left-4 text-slate-400 dark:text-white/20 pointer-events-none">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" />
                            </svg>
                          </div>
                          <input
                            type="url"
                            placeholder={t.step1.urlPlaceholder}
                            value={projectUrl}
                            onChange={(e) => setProjectUrl(e.target.value)}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-12 pr-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all font-medium"
                          />
                        </div>
                        <p className="text-[10px] text-slate-400 dark:text-white/20 leading-relaxed pl-1">
                          {t.step1.urlHint}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Synopsis Field */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-white/40 mb-1.5">{t.step1.synopsisLabel}</label>
                    <textarea
                      placeholder={t.step1.synopsisPlaceholder}
                      rows={3}
                      value={synopsis}
                      onChange={(e) => setSynopsis(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-slate-800/80">
                  <button
                    type="button"
                    disabled={!isStep1Valid}
                    onClick={() => setStep(2)}
                    className="btn-red px-6 py-3 text-sm font-semibold flex items-center gap-2 rounded-lg shadow-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    {t.step1.continueButton}
                    <SVGIcon.ArrowRight />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 2: EMAIL OTP VERIFICATION */}
            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <div>
                  <h2 className="text-lg font-bold flex items-center gap-2 mb-1">
                    <SVGIcon.Mail className="text-accent" />
                    {t.step2.heading}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-white/40">
                    {t.step2.subheading}
                  </p>
                </div>

                <div className="space-y-4">
                  {/* Creator Full Name */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-white/40 mb-1.5">{t.step2.nameLabel}</label>
                    <input
                      type="text"
                      required
                      placeholder={t.step2.namePlaceholder}
                      value={creatorName}
                      onChange={(e) => setCreatorName(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all font-medium"
                    />
                  </div>

                  {/* Email Address */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-white/40 mb-1.5">{t.step2.emailLabel}</label>
                    <div className="relative">
                      <input
                        type="email"
                        required
                        disabled={otpVerified || otpLoading}
                        placeholder={t.step2.emailPlaceholder}
                        value={gmail}
                        onChange={(e) => { setGmail(e.target.value); setOtpError(""); setOtpSent(false); setOtpVal(""); setResendTimer(0); }}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-4 pr-32 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all font-medium disabled:opacity-60"
                      />

                      {!otpVerified && (
                        <button
                          type="button"
                          disabled={!gmail || !gmail.includes("@") || otpLoading || resendTimer > 0}
                          onClick={sendVerificationCode}
                          className="absolute right-1.5 top-1.5 bottom-1.5 bg-primary/10 hover:bg-primary/20 text-accent rounded-md px-3 text-[11px] font-bold uppercase tracking-wider transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {otpLoading ? (
                            <SVGIcon.Loader className="w-4 h-4 animate-spin mx-auto" />
                          ) : otpSent ? (
                            t.step2.resend
                          ) : (
                            t.step2.sendCode
                          )}
                        </button>
                      )}

                      {otpVerified && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-[#1cac78] text-xs font-bold">
                          <SVGIcon.Check className="w-4 h-4 stroke-[3]" />
                          {t.step2.verified}
                        </div>
                      )}
                    </div>
                    {otpError && !otpSent && (
                      <p className="text-[11px] font-bold text-red flex items-center gap-1 mt-1.5">
                        <SVGIcon.Alert className="w-3.5 h-3.5 shrink-0" />
                        {otpError}
                      </p>
                    )}
                  </div>

                  {/* Real OTP verification input */}
                  {otpSent && !otpVerified && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-slate-100/50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3"
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-white/40">
                        <SVGIcon.Alert className="w-4 h-4 text-accent shrink-0" />
                        <span>{t.step2.codeSentPrefix} {gmail}.</span>
                      </div>

                      <div className="flex items-end gap-3">
                        <div className="flex-1">
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-white/20 mb-1">{t.step2.codeLabel}</label>
                          <input
                            type="text"
                            maxLength={6}
                            placeholder="••••••"
                            value={otpVal}
                            onChange={(e) => setOtpVal(e.target.value.replace(/\D/g, ""))}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-2.5 text-center text-lg tracking-[0.4em] font-bold focus:outline-none focus:border-primary transition-all"
                          />
                        </div>

                        <button
                          type="button"
                          disabled={otpVal.length < 6 || otpLoading}
                          onClick={checkOtpCode}
                          className="bg-[#1cac78] hover:bg-[#159a64] text-white rounded-lg px-5 py-2.5 text-sm font-semibold tracking-wide transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed h-[46px]"
                        >
                          {t.step2.verifyCode}
                        </button>
                      </div>

                      {otpError && (
                        <div className="text-[11px] font-bold text-red flex items-center gap-1">
                          <SVGIcon.Alert className="w-3.5 h-3.5" />
                          {otpError}
                        </div>
                      )}

                      {resendTimer > 0 && (
                        <div className="text-[10px] text-slate-400 dark:text-white/25">
                          {t.step2.resendIn} <b>{resendTimer}{t.step2.seconds}</b>
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>

                {/* Footer Controls */}
                <div className="flex justify-between pt-4 border-t border-slate-200 dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-5 py-3 text-sm font-semibold border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-white hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg transition-colors"
                  >
                    {t.step2.back}
                  </button>
                  <button
                    type="button"
                    disabled={!isStep2Valid}
                    onClick={() => setStep(3)}
                    className="btn-red px-6 py-3 text-sm font-semibold flex items-center gap-2 rounded-lg shadow-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    {t.step2.continueButton}
                    <SVGIcon.ArrowRight />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 3: CREATOR PROFILE */}
            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <div>
                  <h2 className="text-lg font-bold flex items-center gap-2 mb-1">
                    <SVGIcon.User className="text-accent" />
                    {t.step3.heading}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-white/40">
                    {t.step3.subheading}
                  </p>
                </div>

                <form onSubmit={handleFinalSubmit} className="space-y-4">
                  {/* City & Country Row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-white/40 mb-1.5">{t.step3.cityLabel}</label>
                      <input
                        type="text"
                        required
                        placeholder={t.step3.cityPlaceholder}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-white/40 mb-1.5">{t.step3.countryLabel}</label>
                      <input
                        type="text"
                        required
                        placeholder={t.step3.countryPlaceholder}
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all font-medium"
                      />
                    </div>
                  </div>

                  {/* Username Profile Link preview */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-white/40 mb-1.5 flex items-center gap-2">
                      <span>{t.step3.usernameLabel}</span>
                      <span className="text-[9px] font-bold text-[#1cac78] bg-[#1cac78]/10 px-1.5 py-0.5 rounded flex items-center gap-0.5 border border-[#1cac78]/20 select-none">
                        <SVGIcon.Lock className="w-2.5 h-2.5" />
                        {t.step3.autoTag}
                      </span>
                    </label>
                    <div className="relative flex items-center">
                      <div className="bg-slate-100 dark:bg-slate-900/60 border-y border-l border-slate-200 dark:border-slate-800 text-slate-400 dark:text-white/35 rounded-l-lg px-3 py-3 text-xs font-bold flex items-center select-none h-[46px]">
                        boxofficezone.com/creators/
                      </div>
                      <input
                        type="text"
                        value={customUsername}
                        readOnly
                        disabled
                        className="w-full bg-slate-50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 rounded-r-lg pl-4 pr-10 py-3 text-sm font-bold text-slate-500 dark:text-white/50 cursor-not-allowed select-none h-[46px]"
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-white/30 pointer-events-none">
                        <SVGIcon.Lock className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-white/20 mt-1">
                      {t.step3.usernameHint}
                    </p>
                  </div>

                  {/* Project URL — real, editable, live-checked */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-white/40 mb-1.5 flex items-center gap-2">
                      <span>{t.step3.slugLabel}</span>
                      {slugStatus === "checking" && (
                        <span className="text-[9px] font-bold text-slate-400 bg-slate-400/10 px-1.5 py-0.5 rounded flex items-center gap-1 select-none">
                          <SVGIcon.Loader className="w-2.5 h-2.5 animate-spin" />
                          {t.step3.slugChecking}
                        </span>
                      )}
                      {slugStatus === "available" && (
                        <span className="text-[9px] font-bold text-[#1cac78] bg-[#1cac78]/10 px-1.5 py-0.5 rounded flex items-center gap-1 border border-[#1cac78]/20 select-none">
                          <SVGIcon.Check className="w-2.5 h-2.5" />
                          {t.step3.slugAvailable}
                        </span>
                      )}
                      {slugStatus === "taken" && (
                        <span className="text-[9px] font-bold text-red bg-red/10 px-1.5 py-0.5 rounded flex items-center gap-1 border border-red/20 select-none">
                          <SVGIcon.Alert className="w-2.5 h-2.5" />
                          {t.step3.slugTaken}
                        </span>
                      )}
                    </label>
                    <div className="relative flex items-center">
                      <div className="bg-slate-100 dark:bg-slate-900/60 border-y border-l border-slate-200 dark:border-slate-800 text-slate-400 dark:text-white/35 rounded-l-lg px-3 py-3 text-xs font-bold flex items-center select-none h-[46px]">
                        boxofficezone.com/projects/
                      </div>
                      <input
                        type="text"
                        value={projectSlug}
                        onChange={(e) => { setSlugSynced(true); setProjectSlug(slugify(e.target.value)); }}
                        className={`w-full bg-white dark:bg-slate-900 border rounded-r-lg pl-4 pr-4 py-3 text-sm font-bold focus:outline-none focus:ring-1 transition-all h-[46px] ${slugStatus === "taken"
                          ? "border-red focus:border-red focus:ring-red/20"
                          : "border-slate-200 dark:border-slate-800 focus:border-primary focus:ring-primary/20"
                          }`}
                      />
                    </div>
                    {slugStatus === "taken" && slugSuggestion && (
                      <p className="text-[11px] text-slate-500 dark:text-white/40 mt-1.5 flex items-center gap-2">
                        {t.step3.slugTakenMessage}
                        <button
                          type="button"
                          onClick={acceptSlugSuggestion}
                          className="font-bold text-accent hover:underline"
                        >
                          {t.step3.slugUseSuggestion.replace("{suggestion}", slugSuggestion)}
                        </button>
                        {t.step3.slugOrEdit}
                      </p>
                    )}
                    {slugStatus !== "taken" && (
                      <p className="text-[10px] text-slate-400 dark:text-white/20 mt-1">
                        {t.step3.slugHint}
                      </p>
                    )}
                  </div>

                  {/* Privacy status note */}
                  <div className="bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-lg p-4 flex items-start gap-3 mt-4">
                    <SVGIcon.Lock className="w-5 h-5 shrink-0 mt-0.5" />
                    <div className="text-left">
                      <h4 className="text-xs font-bold uppercase tracking-wide">{t.step3.privateDraftTitle}</h4>
                      <p className="text-[11px] leading-relaxed mt-0.5">
                        {t.step3.privateDraftBody}
                      </p>
                    </div>
                  </div>

                  {submitError && (
                    <p className="text-[11px] font-bold text-red flex items-center gap-1">
                      <SVGIcon.Alert className="w-3.5 h-3.5 shrink-0" />
                      {submitError}
                    </p>
                  )}

                  {/* Footer Controls */}
                  <div className="flex justify-between pt-4 border-t border-slate-200 dark:border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-5 py-3 text-sm font-semibold border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-white hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg transition-colors"
                    >
                      {t.step3.back}
                    </button>
                    <button
                      type="submit"
                      disabled={!isStep3Valid}
                      className="btn-red px-6 py-3 text-sm font-bold flex items-center gap-2 rounded-lg shadow-lg hover:shadow-red/35 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {submitLoading ? (
                        <>
                          <SVGIcon.Loader className="w-4 h-4 animate-spin" />
                          {t.step3.savingButton}
                        </>
                      ) : (
                        <>
                          {t.step3.finishButton}
                          <SVGIcon.Check className="w-4 h-4 stroke-[3]" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}

            {/* STEP 4: SUCCESS CONGRATULATIONS */}
            {step === 4 && result && (
              <motion.div
                key="step-4"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-6 space-y-6"
              >
                {/* Checkmark Celebration */}
                <div className="relative w-20 h-20 mx-auto">
                  <motion.div
                    className="absolute inset-0 bg-[#1cac78]/10 dark:bg-[#1cac78]/20 rounded-full"
                    animate={{ scale: [1, 1.3, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                  />
                  <div className="relative w-20 h-20 rounded-full bg-[#1cac78] border-4 border-white dark:border-slate-950 flex items-center justify-center text-white shadow-xl shadow-[#1cac78]/30">
                    <SVGIcon.Check className="w-10 h-10 stroke-[3]" />
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="font-serif text-2xl md:text-3xl font-bold">{t.step4.title}</h2>
                  <p className="text-sm text-slate-500 dark:text-white/45 max-w-sm mx-auto leading-relaxed">
                    {t.step4.subtitle}
                  </p>
                </div>

                {/* Account Details Box */}
                <div className="bg-slate-100/50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 rounded-lg p-5 text-left max-w-md mx-auto space-y-3 shadow-inner">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 pb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-white/20">{t.step4.credentialsHeading}</span>
                    <span className="bg-[#1cac78]/10 text-[#1cac78] border border-[#1cac78]/30 rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">{t.step4.draftMode}</span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400 dark:text-white/30 font-medium">{t.step4.projectName}</span>
                      <a
                        href={`/projects/${result.projectSlug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold truncate max-w-[200px] hover:underline text-accent flex items-center gap-1"
                      >
                        {title}
                        <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
                          <polyline points="15 3 21 3 21 9" />
                          <line x1="10" y1="14" x2="21" y2="3" />
                        </svg>
                      </a>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400 dark:text-white/30 font-medium">{uploadMethod === "file" ? t.step4.projectFile : t.step4.projectLink}</span>
                      <span className="font-bold text-[#1cac78] truncate max-w-[200px]">{uploadMethod === "file" ? (selectedFile?.name || t.step4.notAvailable) : (projectUrl || t.step4.notAvailable)}</span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400 dark:text-white/30 font-medium">{t.step4.creatorAccount}</span>
                      <span className="font-bold">{creatorName}</span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400 dark:text-white/30 font-medium">{t.step4.verifiedEmail}</span>
                      <span className="font-bold text-accent">{gmail}</span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400 dark:text-white/30 font-medium">{t.step4.profileUrl}</span>
                      <a
                        href={`/creators/${result.creatorUsername}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-[#1cac78] hover:underline truncate max-w-[200px]"
                      >
                        /creators/{result.creatorUsername}
                      </a>
                    </div>
                  </div>
                </div>

                {/* Finishing Information Alert */}
                <div className="text-xs text-slate-500 dark:text-white/40 flex items-center gap-2 max-w-sm mx-auto text-center justify-center">
                  <SVGIcon.Lock className="w-4 h-4 text-[#1cac78] shrink-0" />
                  <span role="status">{result.emailSent ? t.step4.passwordNotice : t.step4.setupEmailFailed}</span>
                </div>

                {/* Final CTA Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-xs sm:max-w-md mx-auto pt-4">
                  <Link prefetch={false}
                    href="/projects"
                    className="btn-red px-6 py-3.5 text-sm font-semibold rounded-lg text-white text-center shadow-lg transition-all"
                  >
                    {t.step4.browseProjects}
                  </Link>

                  <Link prefetch={false}
                    href="/"
                    className="px-6 py-3.5 text-sm font-semibold border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg transition-colors text-center"
                  >
                    {t.step4.signInHome}
                  </Link>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
