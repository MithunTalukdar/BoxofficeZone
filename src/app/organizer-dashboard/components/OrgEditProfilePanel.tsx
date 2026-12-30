"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Users,
  AlertCircle,
} from "lucide-react";
import { SkeletonList } from "./Skeleton";
import { IMAGE_SPECS, checkImageFile } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";
import { useUser } from "@/context/UserContext";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

const ROLE_OPTIONS = [
  "Admin",
  "Jury & Judges",
  "Administrator Manager",
  "Accounts & Finance",
  "Submission Manager",
  "Ticket Manager",
  "Purchase Manager (Design & Marketing)",
];

type ProfileSnapshot = {
  orgName: string;
  contactEmail: string;
  orgBio: string;
  yourName: string;
  phoneNo: string;
  gender: string;
  birthdate: string;
  profileImage: string;
  position: string;
  role: string;
};

type ProfileFieldKey =
  | "profileImage"
  | "yourName"
  | "orgName"
  | "phoneNo"
  | "gender"
  | "birthdate"
  | "contactEmail"
  | "position"
  | "role";

const BIO_RECOMMENDED_MAX = 500;

function getInitials(name: string, org: string): string {
  const source = (name || org || "BZ").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

const INPUT_CLASS =
  "w-full bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all";

export default function OrgEditProfilePanel() {
  const { user, setUser } = useUser();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // General profile state
  const [orgName, setOrgName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [orgBio, setOrgBio] = useState("");

  // Personal info state
  const [yourName, setYourName] = useState("");
  const [phoneNo, setPhoneNo] = useState("");
  const [gender, setGender] = useState("");
  const [birthdate, setBirthdate] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [profileImageError, setProfileImageError] = useState("");
  const [position, setPosition] = useState("");
  const [role, setRole] = useState("");

  const [initialSnapshot, setInitialSnapshot] = useState<string>("");

  const fieldRefs = useRef<Partial<Record<ProfileFieldKey, HTMLElement | null>>>({});
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const buildSnapshot = (s: ProfileSnapshot) => JSON.stringify(s);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/organizer/profile", { signal: controller.signal })
      .then(async (res) => {
        if (controller.signal.aborted) return;
        if (!res.ok) {
          setLoadError(
            res.status === 403
              ? "Personal organizer profile settings are only available to the workspace owner."
              : "Couldn't load your profile. Please try again.",
          );
          return;
        }
        const json = await res.json();
        if (controller.signal.aborted) return;
        const p = json.data;
        if (!p) return;
        const loaded: ProfileSnapshot = {
          orgName: p.orgName ?? "",
          contactEmail: p.contactEmail ?? "",
          orgBio: p.orgBio ?? "",
          yourName: p.yourName ?? "",
          phoneNo: p.phoneNo ?? "",
          gender: p.gender ?? "",
          birthdate: p.birthdate ?? "",
          profileImage: p.profileImage ?? "",
          position: p.position ?? "",
          role: p.role ?? "",
        };
        setLoadError(null);
        setOrgName(loaded.orgName);
        setContactEmail(loaded.contactEmail);
        setOrgBio(loaded.orgBio);
        setYourName(loaded.yourName);
        setPhoneNo(loaded.phoneNo);
        setGender(loaded.gender);
        setBirthdate(loaded.birthdate);
        setProfileImage(loaded.profileImage);
        setPosition(loaded.position);
        setRole(loaded.role);
        setInitialSnapshot(buildSnapshot(loaded));
      })
      .catch((err) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setLoadError("Couldn't load your profile. Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  const currentSnapshot = useMemo(
    () =>
      buildSnapshot({
        orgName,
        contactEmail,
        orgBio,
        yourName,
        phoneNo,
        gender,
        birthdate,
        profileImage,
        position,
        role,
      }),
    [orgName, contactEmail, orgBio, yourName, phoneNo, gender, birthdate, profileImage, position, role],
  );

  const isDirty = initialSnapshot !== "" && currentSnapshot !== initialSnapshot;

  const profileFields: { key: ProfileFieldKey; label: string; filled: boolean }[] = [
    { key: "profileImage", label: "Profile Image", filled: !!profileImage },
    { key: "yourName", label: "Your Name", filled: !!yourName.trim() },
    { key: "orgName", label: "Organization Name", filled: !!orgName.trim() },
    { key: "phoneNo", label: "Phone No", filled: !!phoneNo.trim() },
    { key: "gender", label: "Gender", filled: !!gender },
    { key: "birthdate", label: "Birthdate", filled: !!birthdate },
    { key: "contactEmail", label: "Email ID", filled: !!contactEmail.trim() },
    { key: "position", label: "Position / Designation", filled: !!position.trim() },
    { key: "role", label: "Role", filled: !!role },
  ];

  const completedFieldsCount = profileFields.filter((f) => f.filled).length;
  const profileCompletionPercent = Math.round((completedFieldsCount / profileFields.length) * 100);
  const isProfileComplete = profileCompletionPercent === 100;
  const missingFields = profileFields.filter((f) => !f.filled);

  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - profileCompletionPercent / 100);

  const jumpToField = (key: ProfileFieldKey) => {
    if (key === "profileImage") {
      fieldRefs.current.profileImage?.scrollIntoView({ behavior: "smooth", block: "center" });
      avatarInputRef.current?.click();
      return;
    }
    const el = fieldRefs.current[key];
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => el.focus(), 220);
  };

  const handleSave = async () => {
    if (saving) return;
    setSaveError(null);
    setSaved(false);
    setSaving(true);
    try {
      const payload: ProfileSnapshot = {
        orgName,
        contactEmail,
        orgBio,
        yourName,
        phoneNo,
        gender,
        birthdate,
        profileImage,
        position,
        role,
      };
      const res = await fetch("/api/v1/organizer/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setSaveError(json?.error?.message ?? "Couldn't save profile changes. Please try again.");
        return;
      }
      if (user && (yourName || profileImage)) {
        setUser({ ...user, name: yourName || user.name, image: profileImage || user.image });
      }
      setInitialSnapshot(buildSnapshot(payload));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setSaveError("Couldn't save profile changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="glass rounded-2xl p-6">
        <SkeletonList rows={5} withBadge={false} />
      </div>
    );
  }

  if (loadError) {
    return (
      <div role="alert" className="glass rounded-2xl p-8 text-center space-y-3 border border-rose-500/20">
        <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center mx-auto">
          <AlertCircle className="w-5 h-5" />
        </div>
        <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Personal Info</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setLoadError(null);
            setAttempt((n) => n + 1);
          }}
          className="btn-ghost text-xs px-4 py-2 border"
        >
          Retry
        </button>
      </div>
    );
  }

  const initials = getInitials(yourName, orgName);
  const displayName = yourName.trim() || "Organizer Name";
  const displayOrg = orgName.trim() || "Your Festival Organization";
  const displayPosition = position.trim() || "Festival Director";

  return (
    <div className="space-y-5 pb-6">
      {/* Studio Hero Header */}
      <div className="glass rounded-2xl p-5 sm:p-6 border border-slate-200/70 dark:border-white/10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #7c3aed 0%, #c026d3 45%, transparent 75%)" }}
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300 text-[10px] font-black uppercase tracking-widest mb-2.5">
              <Sparkles className="w-3 h-3" />
              Organizer Identity Studio
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Manage Profile
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
              Personalize your organizer pass and organization identity shown across your festival workspace and communications.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border ${
                saved
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                  : isDirty
                    ? "border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-300"
                    : "border-slate-200 dark:border-white/10 bg-slate-100/70 dark:bg-white/5 text-slate-500 dark:text-slate-400"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  saved
                    ? "bg-emerald-500"
                    : isDirty
                      ? "bg-amber-400 animate-pulse"
                      : "bg-emerald-400/70"
                }`}
              />
              {saved ? "All changes saved" : isDirty ? "Unsaved changes" : "Up to date"}
            </span>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              style={{
                background: saved
                  ? "linear-gradient(135deg, #10b981 0%, #059669 100%)"
                  : "linear-gradient(135deg, #7c3aed 0%, #a855f7 55%, #c026d3 100%)",
              }}
            >
              {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {saving ? "Saving…" : saved ? "Saved!" : "Save Changes"}
            </button>
          </div>
        </div>

        {saveError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}
      </div>

      {/* Main 2-Column Studio Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-[340px_1fr] gap-5 items-start">
        {/* LEFT — Live Digital Organizer Pass */}
        <div className="xl:sticky xl:top-20 space-y-4">
          <div
            className="rounded-2xl overflow-hidden border shadow-2xl relative"
            style={{
              background: "linear-gradient(160deg, #15102a 0%, #0d0f1d 52%, #190e2b 100%)",
              borderColor: "rgba(167, 139, 250, 0.28)",
            }}
          >
            {/* Subtle glowing corner aurora */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -left-16 w-48 h-48 rounded-full opacity-40 blur-3xl"
              style={{ background: "radial-gradient(circle, #7c3aed, transparent 70%)" }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -right-12 w-48 h-48 rounded-full opacity-35 blur-3xl"
              style={{ background: "radial-gradient(circle, #c026d3, transparent 70%)" }}
            />

            {/* Top cinema pass strip */}
            <div
              className="relative px-4 py-2.5 flex items-center justify-between border-b"
              style={{ borderColor: "rgba(255,255,255,0.08)", backgroundColor: "rgba(255,255,255,0.03)" }}
            >
              <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.18em]" style={{ color: "#c4b5fd" }}>
                <BadgeCheck className="w-3.5 h-3.5" style={{ color: "#a78bfa" }} />
                Live Pass Preview
              </span>
              <span
                className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: isProfileComplete ? "rgba(16,185,129,0.2)" : "rgba(245,158,11,0.18)",
                  color: isProfileComplete ? "#6ee7b7" : "#fcd34d",
                }}
              >
                {isProfileComplete ? "Complete" : `${profileCompletionPercent}% Ready`}
              </span>
            </div>

            {/* Pass Content */}
            <div className="relative p-5 space-y-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-16 h-16 rounded-2xl p-0.5 shrink-0 shadow-lg"
                  style={{ background: "linear-gradient(135deg, #8b5cf6, #ec4899, #22d3ee)" }}
                >
                  <div
                    className="w-full h-full rounded-[14px] overflow-hidden flex items-center justify-center"
                    style={{ backgroundColor: "#0f1022" }}
                  >
                    {profileImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={profileImage} alt="Organizer avatar preview" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-lg font-black tracking-tight" style={{ color: "#e9d5ff" }}>
                        {initials}
                      </span>
                    )}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-base font-black truncate" style={{ color: "#ffffff" }}>
                    {displayName}
                  </p>
                  <p className="text-xs font-semibold truncate" style={{ color: "#c4b5fd" }}>
                    {displayPosition}
                  </p>
                  {role && (
                    <span
                      className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold"
                      style={{ backgroundColor: "rgba(139,92,246,0.22)", color: "#ddd6fe", border: "1px solid rgba(167,139,250,0.3)" }}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      <span className="truncate max-w-[160px]">{role}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Org & Contact Info rows */}
              <div
                className="rounded-xl p-3 space-y-2 border"
                style={{ backgroundColor: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.08)" }}
              >
                <div className="flex items-center gap-2 text-xs min-w-0">
                  <Building2 className="w-3.5 h-3.5 shrink-0" style={{ color: "#a78bfa" }} />
                  <span className="truncate font-semibold" style={{ color: orgName.trim() ? "#f1f5f9" : "#94a3b8" }}>
                    {displayOrg}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs min-w-0">
                  <Mail className="w-3.5 h-3.5 shrink-0" style={{ color: "#f472b6" }} />
                  <span className="truncate" style={{ color: contactEmail.trim() ? "#cbd5e1" : "#64748b" }}>
                    {contactEmail.trim() || "No email added yet"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs min-w-0">
                  <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: "#38bdf8" }} />
                  <span className="truncate" style={{ color: phoneNo.trim() ? "#cbd5e1" : "#64748b" }}>
                    {phoneNo.trim() || "No phone added yet"}
                  </span>
                </div>
              </div>

              {/* Live bio preview */}
              <p className="text-[11px] leading-relaxed line-clamp-3" style={{ color: orgBio.trim() ? "#cbd5e1" : "#64748b" }}>
                {orgBio.trim() || "Add a short organization biography to tell creators, submitters and guests about your festival vision."}
              </p>

              {/* Radial readiness footer */}
              <div
                className="pt-3 border-t flex items-center justify-between gap-3"
                style={{ borderColor: "rgba(255,255,255,0.08)" }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-12 h-12 shrink-0">
                    <svg className="w-12 h-12 -rotate-90" viewBox="0 0 56 56">
                      <circle cx="28" cy="28" r={ringRadius} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4.5" />
                      <circle
                        cx="28"
                        cy="28"
                        r={ringRadius}
                        fill="none"
                        stroke={isProfileComplete ? "#34d399" : "#a855f7"}
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                        style={{ transition: "stroke-dashoffset 0.5s ease" }}
                      />
                    </svg>
                    <span
                      className="absolute inset-0 flex items-center justify-center text-[10px] font-black"
                      style={{ color: "#ffffff" }}
                    >
                      {profileCompletionPercent}%
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black truncate" style={{ color: "#ffffff" }}>
                      {isProfileComplete ? "Verified Profile" : "Profile Strength"}
                    </p>
                    <p className="text-[10px]" style={{ color: "#94a3b8" }}>
                      {completedFieldsCount} of {profileFields.length} fields filled
                    </p>
                  </div>
                </div>
                <span className="text-[9px] font-mono uppercase tracking-widest shrink-0" style={{ color: "#64748b" }}>
                  BOZ · ORG
                </span>
              </div>
            </div>
          </div>

          {/* Helpful Quick Tip */}
          <div className="glass rounded-xl p-3.5 border border-slate-200/70 dark:border-white/10 flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              Updates to your <span className="font-bold text-slate-700 dark:text-slate-200">Name</span> and{" "}
              <span className="font-bold text-slate-700 dark:text-slate-200">Profile Image</span> automatically sync with your dashboard header after saving.
            </p>
          </div>
        </div>

        {/* RIGHT — Interactive Checklist + Form Groups */}
        <div className="space-y-4 min-w-0">
          {/* Interactive Profile Completion Checklist */}
          <div
            className={`glass rounded-2xl p-4 sm:p-5 border transition-all ${
              isProfileComplete
                ? "border-emerald-500/30 bg-emerald-500/[0.04]"
                : "border-amber-400/30 bg-amber-400/[0.04]"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isProfileComplete
                    ? "bg-emerald-500/15 text-emerald-500"
                    : "bg-amber-400/15 text-amber-500"
                }`}
              >
                {isProfileComplete ? <CheckCircle2 className="w-5 h-5" /> : <Sparkles className="w-4 h-4" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-xs sm:text-sm font-black truncate ${isProfileComplete ? "text-emerald-600 dark:text-emerald-400" : "text-amber-700 dark:text-amber-300"}`}>
                    {isProfileComplete ? "Your organizer profile is 100% complete!" : "Complete your profile — click any item to jump right to it"}
                  </p>
                  <span className={`text-[11px] font-black shrink-0 ${isProfileComplete ? "text-emerald-500" : "text-amber-500"}`}>
                    {completedFieldsCount}/{profileFields.length}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden mt-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${profileCompletionPercent}%` }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className={`h-full rounded-full ${isProfileComplete ? "bg-emerald-500" : "bg-gradient-to-r from-amber-400 via-fuchsia-500 to-violet-500"}`}
                  />
                </div>
              </div>
            </div>

            {!isProfileComplete && (
              <div className="flex flex-wrap gap-1.5 mt-3.5">
                {missingFields.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => jumpToField(f.key)}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-lg border border-amber-400/35 text-amber-700 dark:text-amber-300 bg-white/70 dark:bg-slate-900/60 hover:bg-amber-400/15 hover:border-amber-400/60 transition-all cursor-pointer"
                  >
                    + {f.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Group 1: Identity & Avatar */}
          <section className="glass rounded-2xl p-4 sm:p-6 border border-slate-200/70 dark:border-white/10 space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-white/10">
              <div className="w-8 h-8 rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">Identity &amp; Avatar</h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Your display photo, full name, and official role inside the festival.</p>
              </div>
            </div>

            {/* Avatar uploader */}
            <div
              ref={(el) => { fieldRefs.current.profileImage = el; }}
              className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border border-dashed border-slate-300 dark:border-white/15 bg-slate-50/60 dark:bg-white/[0.02]"
            >
              <div className="relative w-20 h-20 rounded-2xl overflow-hidden shrink-0 border-2 border-violet-500/30 bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
                {profileImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <Camera className="w-7 h-7 text-slate-400" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs font-bold text-slate-800 dark:text-white">Profile Image</p>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-200 text-xs font-bold hover:bg-violet-500/20 transition-all">
                    <Camera className="w-3.5 h-3.5" />
                    {profileImage ? "Change Photo" : "Upload Photo"}
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (!f) return;
                        const sizeError = checkImageFile(f, IMAGE_SPECS.avatar);
                        setProfileImageError(sizeError ?? "");
                        if (!sizeError) setProfileImage(await readFileAsDataUrl(f));
                      }}
                    />
                  </label>
                  {profileImage && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileImage("");
                        setProfileImageError("");
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300 text-xs font-bold hover:bg-rose-500/20 transition-all cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>
                <ImageSpecHint spec={IMAGE_SPECS.avatar} className="text-[10px] text-slate-400" />
                {profileImageError && <p className="text-[11px] font-semibold text-rose-500">{profileImageError}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="org-profile-name" className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  <User className="w-3.5 h-3.5 text-violet-500" />
                  Your Name
                </label>
                <input
                  id="org-profile-name"
                  ref={(el) => { fieldRefs.current.yourName = el; }}
                  type="text"
                  value={yourName}
                  onChange={(e) => setYourName(e.target.value)}
                  placeholder="Full name"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="org-profile-position" className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-fuchsia-500" />
                  Position / Designation
                </label>
                <input
                  id="org-profile-position"
                  ref={(el) => { fieldRefs.current.position = el; }}
                  type="text"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="e.g. Festival Director"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="org-profile-role" className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  Role
                </label>
                <select
                  id="org-profile-role"
                  ref={(el) => { fieldRefs.current.role = el; }}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">Select role</option>
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Group 2: Contact & Personal Details */}
          <section className="glass rounded-2xl p-4 sm:p-6 border border-slate-200/70 dark:border-white/10 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-white/10">
              <div className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">Contact &amp; Personal</h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Direct reachability details for festival coordination and verification.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="org-profile-email" className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  <Mail className="w-3.5 h-3.5 text-sky-500" />
                  Email ID
                </label>
                <input
                  id="org-profile-email"
                  ref={(el) => { fieldRefs.current.contactEmail = el; }}
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="director@yourfestival.org"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="org-profile-phone" className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-500" />
                  Phone No
                </label>
                <input
                  id="org-profile-phone"
                  ref={(el) => { fieldRefs.current.phoneNo = el; }}
                  type="tel"
                  value={phoneNo}
                  onChange={(e) => setPhoneNo(e.target.value)}
                  placeholder="+1 000 000 0000"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="org-profile-gender" className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  <Users className="w-3.5 h-3.5 text-violet-500" />
                  Gender
                </label>
                <select
                  id="org-profile-gender"
                  ref={(el) => { fieldRefs.current.gender = el; }}
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="non-binary">Non-binary</option>
                  <option value="prefer-not-to-say">Prefer not to say</option>
                </select>
              </div>

              <div>
                <label htmlFor="org-profile-birthdate" className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  Birthdate
                </label>
                <input
                  id="org-profile-birthdate"
                  ref={(el) => { fieldRefs.current.birthdate = el; }}
                  type="date"
                  value={birthdate}
                  onChange={(e) => setBirthdate(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </section>

          {/* Group 3: Organization & Biography */}
          <section className="glass rounded-2xl p-4 sm:p-6 border border-slate-200/70 dark:border-white/10 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-white/10">
              <div className="w-8 h-8 rounded-xl bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">Organization &amp; Biography</h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Tell creators, judges, and attendees who runs your festival.</p>
              </div>
            </div>

            <div>
              <label htmlFor="org-profile-orgname" className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                <Building2 className="w-3.5 h-3.5 text-fuchsia-500" />
                Organization Name
              </label>
              <input
                id="org-profile-orgname"
                ref={(el) => { fieldRefs.current.orgName = el; }}
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="e.g. Cinema Horizon Society"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="org-profile-bio" className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                  <FileText className="w-3.5 h-3.5 text-violet-500" />
                  Biography / Description
                </label>
                <span className={`text-[10px] font-bold ${orgBio.length > BIO_RECOMMENDED_MAX ? "text-amber-500" : "text-slate-400"}`}>
                  {orgBio.length} / {BIO_RECOMMENDED_MAX} chars
                </span>
              </div>
              <textarea
                id="org-profile-bio"
                value={orgBio}
                onChange={(e) => setOrgBio(e.target.value)}
                rows={4}
                placeholder="Share your festival's mission, history, and what makes it special for creators, submitters and audiences…"
                className={`${INPUT_CLASS} resize-y leading-relaxed`}
              />
            </div>
          </section>

          {/* Bottom Save Reminder when Dirty */}
          {isDirty && (
            <div className="glass rounded-2xl p-4 border border-amber-400/35 bg-amber-400/[0.06] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                You have unsaved profile changes.
              </p>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white transition-all hover:brightness-110 disabled:opacity-60 cursor-pointer"
                style={{ background: "linear-gradient(135deg, #7c3aed 0%, #c026d3 100%)" }}
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
