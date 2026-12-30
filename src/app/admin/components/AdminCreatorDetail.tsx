"use client";

import { useState } from "react";
import { BLANK_AVATAR } from "@/lib/avatar";
import AdminMembershipEditor from "./AdminMembershipEditor";
import AdminListEditor from "./AdminListEditor";

type CreatorProfile = {
  username: string;
  designation: string | null;
  city: string | null;
  country: string | null;
  language: string | null;
  companyName: string | null;
  companyRegistrationNumber: string | null;
  memberSince: string | null;
  bio: string | null;
  phone: string | null;
  address: string | null;
  postalCode: string | null;
  profileImage: string | null;
  bannerImage: string | null;
  isVerified: boolean;
  birthDate: string | null;
  livesIn: string | null;
  gender: string | null;
  nationality: string | null;
  height: string | null;
  weight: string | null;
  zodiacSign: string | null;
  eyeColor: string | null;
  skinColor: string | null;
  married: string | null;
  children: string | null;
  customFieldLabel: string | null;
  customFieldValue: string | null;
  socialLinks: { id: string; platform: string; url: string }[];
  education: { id: string; degree: string; institution: string; year: string | null; fieldOfStudy: string | null }[];
  // Field names match CreatorNews (title/source/date/url/imageUrl) — a
  // prior version of this type used mismatched names (newsName/
  // publisherName/newsUrl/thumbnailUrl) that don't exist on the model, so
  // News Coverage always rendered blank; fixed here.
  news: { id: string; title: string; source: string | null; date: string | null; url: string | null; imageUrl: string | null }[];
  attachments: { id: string; title: string; url: string; fileSize: string | null; fileType: string | null }[];
  gallery: { id: string; url: string }[];
};

type ProjectDetail = {
  id: string;
  slug: string;
  title: string;
  type: string;
  genre: string[];
  runtime: string;
  country: string;
  year: string;
  synopsis: string;
  language: string;
  city: string;
  category: string[];
  profileRoles: string[];
  projectWebsite: string;
  titleOriginal: string;
  synopsisOriginal: string;
  credits: { role: string; name: string }[];
  awards: { festival: string; category: string | null; year: string | null; type: string | null; country: string | null; place: string | null; date: string | null }[];
  specs: { key: string; value: string }[];
  screenerUrl: string;
  trailerUrl: string;
  websiteUrl: string;
  filePrivacy: string;
  filePassword: string;
  downloadPermission: string;
  status: string;
  visibility: string;
  posterUrl: string;
  bannerImage: string;
  additionalImages: string[];
  socialLinks: { platform: string; url: string }[];
  attachments: { title: string; url: string }[];
  news: { newsName: string; publisherName: string; newsUrl: string; thumbnailUrl: string }[];
  accreditations: { organization: string; title: string | null; date: string | null; description: string | null; country: string | null }[];
  suspended: boolean;
  suspendReason: string | null;
  submissions: number;
  selections: number;
  finalists: number;
  honorableMentions: number;
  withdrawn: number;
  notSelected: number;
  createdAt: string;
  updatedAt: string;
};

export type CreatorDetail = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  image: string | null;
  role: string;
  creatorMembership: string;
  hasOrganizerAccount: boolean;
  suspended: boolean;
  createdAt: string;
  profile: CreatorProfile;
  projectCount: number;
  submissionCount: number;
  projects: ProjectDetail[];
};

function formatDateTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("sv-SE", { hour12: false }).slice(0, 16);
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
      <span className="text-xs text-slate-400 shrink-0">{label}</span>
      <span className="text-xs font-bold text-slate-800 dark:text-white text-right break-words">{value}</span>
    </div>
  );
}

function Section({ title, children, count }: { title: string; children: React.ReactNode; count?: number }) {
  return (
    <div className="glass rounded-xl p-5">
      <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-3">
        {title}
        {count !== undefined && <span className="ml-1.5 text-slate-300 dark:text-slate-600">({count})</span>}
      </h3>
      {children}
    </div>
  );
}

function Empty() {
  return <p className="text-xs text-slate-400 italic">Nothing entered.</p>;
}

function SwitchToggle({ label, on, onClick, disabled }: { label: string; on: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className="flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
      <span className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors duration-200 ${on ? "bg-primary" : "bg-slate-200 dark:bg-slate-700"}`}>
        <span className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 ${on ? "translate-x-4" : "translate-x-0"}`} />
      </span>
      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">{label}</span>
    </button>
  );
}

type ProjectEditFields = {
  title: string;
  titleOriginal: string;
  synopsis: string;
  synopsisOriginal: string;
  projectType: string;
  categories: string; // comma-separated
  genres: string; // comma-separated
  profileRoles: string; // comma-separated
  runtime: string;
  country: string;
  city: string;
  language: string;
  completionYear: string;
  projectWebsite: string;
  posterUrl: string;
  coverPhotoUrl: string;
  trailerUrl: string;
  mainProjectUrl: string;
  visibility: "public" | "draft" | "private";
  filePrivacy: string;
  filePassword: string;
  downloadPermission: string;
  credits: { role: string; name: string }[];
  specs: { key: string; value: string }[];
  awards: { festival: string; category: string; year: string; type: string; country: string; place: string; date: string }[];
  accreditations: { organization: string; title: string; date: string; description: string; country: string }[];
  news: { newsName: string; publisherName: string; newsUrl: string; thumbnailUrl: string }[];
  attachments: { title: string; url: string }[];
  socialLinks: { platform: string; url: string }[];
  gallery: { url: string }[];
};

function statusToVisibility(status: string): ProjectEditFields["visibility"] {
  if (status === "Public") return "public";
  if (status === "Draft") return "draft";
  return "private";
}

function buildProjectEditForm(project: ProjectDetail): ProjectEditFields {
  return {
    title: project.title,
    titleOriginal: project.titleOriginal,
    synopsis: project.synopsis,
    synopsisOriginal: project.synopsisOriginal,
    projectType: project.type,
    categories: project.category.join(", "),
    genres: project.genre.join(", "),
    profileRoles: project.profileRoles.join(", "),
    runtime: project.runtime,
    country: project.country,
    city: project.city,
    language: project.language,
    completionYear: project.year,
    projectWebsite: project.projectWebsite,
    posterUrl: project.posterUrl,
    coverPhotoUrl: project.bannerImage,
    trailerUrl: project.trailerUrl,
    mainProjectUrl: project.screenerUrl,
    visibility: statusToVisibility(project.status),
    filePrivacy: project.filePrivacy,
    filePassword: "",
    downloadPermission: project.downloadPermission,
    credits: project.credits.length ? project.credits.map((c) => ({ ...c })) : [],
    specs: project.specs.length ? project.specs.map((s) => ({ ...s })) : [],
    awards: project.awards.map((a) => ({ festival: a.festival, category: a.category ?? "", year: a.year ?? "", type: a.type ?? "", country: a.country ?? "", place: a.place ?? "", date: a.date ?? "" })),
    accreditations: project.accreditations.map((a) => ({ organization: a.organization, title: a.title ?? "", date: a.date ?? "", description: a.description ?? "", country: a.country ?? "" })),
    news: project.news.map((n) => ({ newsName: n.newsName, publisherName: n.publisherName ?? "", newsUrl: n.newsUrl ?? "", thumbnailUrl: n.thumbnailUrl ?? "" })),
    attachments: project.attachments.map((a) => ({ title: a.title, url: a.url })),
    socialLinks: project.socialLinks.map((s) => ({ platform: s.platform, url: s.url })),
    gallery: project.additionalImages.map((url) => ({ url })),
  };
}

function ProjectCard({ project, busy, onToggleSuspend, onEdit, onDelete }: {
  project: ProjectDetail;
  busy: boolean;
  onToggleSuspend: (suspended: boolean, reason?: string) => void;
  onEdit: (fields: ProjectEditFields) => Promise<boolean>;
  onDelete: (reason?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<ProjectEditFields>(() => buildProjectEditForm(project));
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const editInput = "w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20";
  const editLabel = "block text-[10px] font-bold text-slate-500 mb-1";

  const openEditForm = () => {
    setEditForm(buildProjectEditForm(project));
    setEditError("");
    setEditing(true);
  };

  const saveEdit = async () => {
    setEditSaving(true);
    setEditError("");
    const ok = await onEdit(editForm);
    setEditSaving(false);
    if (ok) setEditing(false);
    else setEditError("Failed to save changes. Please try again.");
  };

  return (
    <div className="glass rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-4 p-4 text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          {project.posterUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={project.posterUrl} alt="" className="w-10 h-14 rounded object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
          ) : (
            <div className="w-10 h-14 rounded bg-slate-100 dark:bg-slate-800 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="font-bold text-sm text-slate-800 dark:text-white truncate">{project.title}</p>
              {project.suspended && <span className="text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-[#e22635]/15 text-[#e22635] shrink-0">Suspended</span>}
            </div>
            <p className="text-[11px] text-slate-400">
              {project.type || "—"} &middot; {project.year || "—"} &middot; {project.status}
              {project.submissions > 0 && <> &middot; {project.submissions} submissions</>}
            </p>
          </div>
        </div>
        <svg className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4 border-t border-slate-100 dark:border-slate-800 pt-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <a href={`/projects/${project.slug}`} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40 hover:text-accent transition-all">
              View public page
            </a>
            {project.suspended ? (
              <div className="flex items-center gap-2">
                {project.suspendReason && <span className="text-[11px] text-slate-400">Reason: {project.suspendReason}</span>}
                <button type="button" disabled={busy} onClick={() => onToggleSuspend(false)} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-[#1cac78]/30 text-[#1cac78] hover:bg-[#1cac78]/10 transition-all disabled:opacity-50">
                  Unsuspend
                </button>
              </div>
            ) : rejecting ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  autoFocus
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason (optional)"
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#e22635] focus:ring-1 focus:ring-[#e22635]/20"
                />
                <button type="button" onClick={() => { setRejecting(false); setReason(""); }} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
                  Cancel
                </button>
                <button type="button" disabled={busy} onClick={() => { onToggleSuspend(true, reason.trim() || undefined); setRejecting(false); setReason(""); }} className="text-[11px] font-bold px-3 py-1.5 rounded-lg bg-[#e22635] text-white hover:bg-[#e22635]/90 transition-all disabled:opacity-50">
                  Confirm Suspend
                </button>
              </div>
            ) : (
              <button type="button" disabled={busy} onClick={() => setRejecting(true)} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10 transition-all disabled:opacity-50">
                Suspend Project
              </button>
            )}

            <div className="flex items-center gap-2">
              <button type="button" onClick={() => (editing ? setEditing(false) : openEditForm())} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-primary/30 text-accent hover:bg-primary/10 transition-all">
                {editing ? "Close Editor" : "Edit Project"}
              </button>
              <button type="button" onClick={() => setDeleting(true)} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10 transition-all">
                Delete Project
              </button>
            </div>
          </div>

          {/* Admin override note */}
          <p className="text-[10px] text-slate-400 -mt-2">
            Editing or deleting here always works, even if the creator&apos;s own edit is currently locked by an active festival submission.
          </p>

          {editing && (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-5 max-h-[70vh] overflow-y-auto">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Overview</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className={editLabel}>Title</label>
                    <input type="text" value={editForm.title} onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Title (Original)</label>
                    <input type="text" value={editForm.titleOriginal} onChange={(e) => setEditForm((f) => ({ ...f, titleOriginal: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Type</label>
                    <input type="text" value={editForm.projectType} onChange={(e) => setEditForm((f) => ({ ...f, projectType: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Categories (comma-separated)</label>
                    <input type="text" value={editForm.categories} onChange={(e) => setEditForm((f) => ({ ...f, categories: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Genres (comma-separated)</label>
                    <input type="text" value={editForm.genres} onChange={(e) => setEditForm((f) => ({ ...f, genres: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Profile Roles (comma-separated)</label>
                    <input type="text" value={editForm.profileRoles} onChange={(e) => setEditForm((f) => ({ ...f, profileRoles: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Runtime</label>
                    <input type="text" value={editForm.runtime} onChange={(e) => setEditForm((f) => ({ ...f, runtime: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Country</label>
                    <input type="text" value={editForm.country} onChange={(e) => setEditForm((f) => ({ ...f, country: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>City</label>
                    <input type="text" value={editForm.city} onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Language</label>
                    <input type="text" value={editForm.language} onChange={(e) => setEditForm((f) => ({ ...f, language: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Completion Year</label>
                    <input type="text" value={editForm.completionYear} onChange={(e) => setEditForm((f) => ({ ...f, completionYear: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Website</label>
                    <input type="text" value={editForm.projectWebsite} onChange={(e) => setEditForm((f) => ({ ...f, projectWebsite: e.target.value }))} className={editInput} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={editLabel}>Synopsis</label>
                    <textarea rows={2} value={editForm.synopsis} onChange={(e) => setEditForm((f) => ({ ...f, synopsis: e.target.value }))} className={`${editInput} resize-none`} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={editLabel}>Synopsis (Original)</label>
                    <textarea rows={2} value={editForm.synopsisOriginal} onChange={(e) => setEditForm((f) => ({ ...f, synopsisOriginal: e.target.value }))} className={`${editInput} resize-none`} />
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Links &amp; Access</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={editLabel}>Poster / Cover Image URL</label>
                    <input type="text" value={editForm.posterUrl} onChange={(e) => setEditForm((f) => ({ ...f, posterUrl: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Banner / Cover Photo URL</label>
                    <input type="text" value={editForm.coverPhotoUrl} onChange={(e) => setEditForm((f) => ({ ...f, coverPhotoUrl: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Trailer URL</label>
                    <input type="text" value={editForm.trailerUrl} onChange={(e) => setEditForm((f) => ({ ...f, trailerUrl: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Main File / Screener URL</label>
                    <input type="text" value={editForm.mainProjectUrl} onChange={(e) => setEditForm((f) => ({ ...f, mainProjectUrl: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Visibility</label>
                    <select value={editForm.visibility} onChange={(e) => setEditForm((f) => ({ ...f, visibility: e.target.value as ProjectEditFields["visibility"] }))} className={editInput}>
                      <option value="public">Public</option>
                      <option value="draft">Draft</option>
                      <option value="private">Private</option>
                    </select>
                  </div>
                  <div>
                    <label className={editLabel}>File Privacy</label>
                    <select value={editForm.filePrivacy} onChange={(e) => setEditForm((f) => ({ ...f, filePrivacy: e.target.value }))} className={editInput}>
                      <option value="public">Public</option>
                      <option value="private">Private</option>
                      <option value="festival">Festival</option>
                      <option value="password">Password</option>
                    </select>
                  </div>
                  <div>
                    <label className={editLabel}>File Password</label>
                    <input type="password" autoComplete="new-password" placeholder="Leave blank to keep existing password" value={editForm.filePassword} onChange={(e) => setEditForm((f) => ({ ...f, filePassword: e.target.value }))} className={editInput} />
                  </div>
                  <div>
                    <label className={editLabel}>Download Permission</label>
                    <select value={editForm.downloadPermission} onChange={(e) => setEditForm((f) => ({ ...f, downloadPermission: e.target.value }))} className={editInput}>
                      <option value="request">Request</option>
                      <option value="allow">Allow</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Credits</p>
                <AdminListEditor
                  items={editForm.credits}
                  fields={[{ key: "role", label: "Role" }, { key: "name", label: "Name" }]}
                  onChange={(credits) => setEditForm((f) => ({ ...f, credits }))}
                  addLabel="Add Credit"
                  emptyRow={{ role: "", name: "" }}
                />
              </div>

              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Technical Specs</p>
                <AdminListEditor
                  items={editForm.specs}
                  fields={[{ key: "key", label: "Spec" }, { key: "value", label: "Value" }]}
                  onChange={(specs) => setEditForm((f) => ({ ...f, specs }))}
                  addLabel="Add Spec"
                  emptyRow={{ key: "", value: "" }}
                />
              </div>

              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Awards</p>
                <AdminListEditor
                  items={editForm.awards}
                  fields={[
                    { key: "festival", label: "Festival", wide: true },
                    { key: "type", label: "Type (e.g. Winner)" },
                    { key: "category", label: "Category" },
                    { key: "year", label: "Year" },
                    { key: "country", label: "Country" },
                    { key: "place", label: "Place" },
                    { key: "date", label: "Date" },
                  ]}
                  onChange={(awards) => setEditForm((f) => ({ ...f, awards }))}
                  addLabel="Add Award"
                  emptyRow={{ festival: "", category: "", year: "", type: "", country: "", place: "", date: "" }}
                />
              </div>

              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Accreditations</p>
                <AdminListEditor
                  items={editForm.accreditations}
                  fields={[
                    { key: "organization", label: "Organization", wide: true },
                    { key: "title", label: "Title" },
                    { key: "date", label: "Date" },
                    { key: "country", label: "Country" },
                    { key: "description", label: "Description", wide: true },
                  ]}
                  onChange={(accreditations) => setEditForm((f) => ({ ...f, accreditations }))}
                  addLabel="Add Accreditation"
                  emptyRow={{ organization: "", title: "", date: "", description: "", country: "" }}
                />
              </div>

              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">News Coverage</p>
                <AdminListEditor
                  items={editForm.news}
                  fields={[
                    { key: "newsName", label: "Headline", wide: true },
                    { key: "publisherName", label: "Publisher" },
                    { key: "newsUrl", label: "URL" },
                    { key: "thumbnailUrl", label: "Thumbnail URL" },
                  ]}
                  onChange={(news) => setEditForm((f) => ({ ...f, news }))}
                  addLabel="Add News Item"
                  emptyRow={{ newsName: "", publisherName: "", newsUrl: "", thumbnailUrl: "" }}
                />
              </div>

              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Attachments</p>
                <AdminListEditor
                  items={editForm.attachments}
                  fields={[{ key: "title", label: "Title" }, { key: "url", label: "URL" }]}
                  onChange={(attachments) => setEditForm((f) => ({ ...f, attachments }))}
                  addLabel="Add Attachment"
                  emptyRow={{ title: "", url: "" }}
                />
              </div>

              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Social Links</p>
                <AdminListEditor
                  items={editForm.socialLinks}
                  fields={[{ key: "platform", label: "Platform" }, { key: "url", label: "URL" }]}
                  onChange={(socialLinks) => setEditForm((f) => ({ ...f, socialLinks }))}
                  addLabel="Add Social Link"
                  emptyRow={{ platform: "", url: "" }}
                />
              </div>

              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Gallery</p>
                <AdminListEditor
                  items={editForm.gallery}
                  fields={[{ key: "url", label: "Image URL", wide: true }]}
                  onChange={(gallery) => setEditForm((f) => ({ ...f, gallery }))}
                  addLabel="Add Image"
                  emptyRow={{ url: "" }}
                />
              </div>

              {editError && <p className="text-[11px] font-bold text-[#e22635]">{editError}</p>}
              <div className="flex items-center gap-2 justify-end">
                <button type="button" onClick={() => setEditing(false)} className="text-[11px] font-bold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
                  Cancel
                </button>
                <button type="button" disabled={editSaving} onClick={saveEdit} className="text-[11px] font-bold px-4 py-1.5 rounded-lg bg-primary text-white hover:bg-primary/90 transition-all disabled:opacity-50">
                  {editSaving ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </div>
          )}

          {deleting && (
            <div className="rounded-xl border border-[#e22635]/20 bg-[#e22635]/5 p-4 flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="text-sm font-bold text-[#e22635]">Permanently delete this project?</p>
                <p className="text-[11px] text-slate-400 mt-0.5">This removes all its submissions, scores, and payment records. Cannot be undone.</p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="Reason (optional, sent to creator)"
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#e22635] focus:ring-1 focus:ring-[#e22635]/20"
                />
                <button type="button" onClick={() => { setDeleting(false); setDeleteReason(""); }} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
                  Cancel
                </button>
                <button type="button" onClick={() => { onDelete(deleteReason.trim() || undefined); setDeleting(false); setDeleteReason(""); }} className="text-[11px] font-bold px-3 py-1.5 rounded-lg bg-[#e22635] text-white hover:bg-[#e22635]/90 transition-all">
                  Confirm Delete
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Section title="Overview">
              <Row label="Title (Original)" value={project.titleOriginal || "—"} />
              <Row label="Type" value={project.type || "—"} />
              <Row label="Categories" value={project.category.length ? project.category.join(", ") : "—"} />
              <Row label="Genres" value={project.genre.length ? project.genre.join(", ") : "—"} />
              <Row label="Profile Roles" value={project.profileRoles.length ? project.profileRoles.join(", ") : "—"} />
              <Row label="Runtime" value={project.runtime || "—"} />
              <Row label="Country" value={project.country || "—"} />
              <Row label="City" value={project.city || "—"} />
              <Row label="Language" value={project.language || "—"} />
              <Row label="Completion Year" value={project.year || "—"} />
              <Row label="Synopsis" value={project.synopsis || "—"} />
              <Row label="Synopsis (Original)" value={project.synopsisOriginal || "—"} />
              <Row label="Website" value={project.projectWebsite || "—"} />
            </Section>

            <Section title="Links & Access">
              <Row label="Screener URL" value={project.screenerUrl || "—"} />
              <Row label="Trailer URL" value={project.trailerUrl || "—"} />
              <Row label="Visibility" value={project.visibility} />
              <Row label="File Privacy" value={project.filePrivacy} />
              <Row label="Download Permission" value={project.downloadPermission} />
              <Row label="Created" value={formatDateTime(project.createdAt)} />
              <Row label="Updated" value={formatDateTime(project.updatedAt)} />
            </Section>

            <Section title="Credits" count={project.credits.length}>
              {project.credits.length ? (
                <div className="space-y-2">
                  {project.credits.map((c, i) => <Row key={i} label={c.role} value={c.name} />)}
                </div>
              ) : <Empty />}
            </Section>

            <Section title="Technical Specs" count={project.specs.length}>
              {project.specs.length ? (
                <div className="space-y-2">
                  {project.specs.map((s, i) => <Row key={i} label={s.key} value={s.value} />)}
                </div>
              ) : <Empty />}
            </Section>

            <Section title="Awards" count={project.awards.length}>
              {project.awards.length ? (
                <div className="space-y-2">
                  {project.awards.map((a, i) => (
                    <div key={i} className="text-xs border-b border-slate-100 dark:border-slate-800/60 last:border-0 pb-2 last:pb-0">
                      <p className="font-bold text-slate-800 dark:text-white">{a.festival} {a.type && <span className="text-slate-400 font-normal">&middot; {a.type}</span>}</p>
                      <p className="text-slate-400">{[a.category, a.year, a.country, a.place].filter(Boolean).join(" · ") || "—"}</p>
                    </div>
                  ))}
                </div>
              ) : <Empty />}
            </Section>

            <Section title="Accreditations" count={project.accreditations.length}>
              {project.accreditations.length ? (
                <div className="space-y-2">
                  {project.accreditations.map((a, i) => (
                    <div key={i} className="text-xs border-b border-slate-100 dark:border-slate-800/60 last:border-0 pb-2 last:pb-0">
                      <p className="font-bold text-slate-800 dark:text-white">{a.organization}</p>
                      <p className="text-slate-400">{[a.title, a.date, a.country].filter(Boolean).join(" · ") || "—"}</p>
                      {a.description && <p className="text-slate-400 mt-0.5">{a.description}</p>}
                    </div>
                  ))}
                </div>
              ) : <Empty />}
            </Section>

            <Section title="News Coverage" count={project.news.length}>
              {project.news.length ? (
                <div className="space-y-2">
                  {project.news.map((n, i) => (
                    <div key={i} className="text-xs border-b border-slate-100 dark:border-slate-800/60 last:border-0 pb-2 last:pb-0">
                      <p className="font-bold text-slate-800 dark:text-white">{n.newsName}</p>
                      <p className="text-slate-400">{n.publisherName || "—"} {n.newsUrl && <>&middot; {n.newsUrl}</>}</p>
                    </div>
                  ))}
                </div>
              ) : <Empty />}
            </Section>

            <Section title="Attachments" count={project.attachments.length}>
              {project.attachments.length ? (
                <div className="space-y-2">
                  {project.attachments.map((a, i) => <Row key={i} label={a.title} value={<a href={a.url} target="_blank" rel="noopener noreferrer" className="text-accent">Open</a>} />)}
                </div>
              ) : <Empty />}
            </Section>

            <Section title="Social Links" count={project.socialLinks.length}>
              {project.socialLinks.length ? (
                <div className="space-y-2">
                  {project.socialLinks.map((s, i) => <Row key={i} label={s.platform} value={s.url} />)}
                </div>
              ) : <Empty />}
            </Section>

            <Section title="Gallery" count={project.additionalImages.length}>
              {project.additionalImages.length ? (
                <div className="flex flex-wrap gap-2">
                  {project.additionalImages.map((url, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={url} alt="" className="w-16 h-16 rounded-lg object-cover border border-slate-100 dark:border-slate-800" />
                  ))}
                </div>
              ) : <Empty />}
            </Section>

            <Section title="Selection Stats">
              <Row label="Submissions" value={project.submissions} />
              <Row label="Selected" value={project.selections} />
              <Row label="Finalists" value={project.finalists} />
              <Row label="Honorable Mentions" value={project.honorableMentions} />
              <Row label="Not Selected" value={project.notSelected} />
              <Row label="Withdrawn" value={project.withdrawn} />
            </Section>
          </div>
        </div>
      )}
    </div>
  );
}

type CreatorEditFields = {
  name: string;
  designation: string;
  city: string;
  country: string;
  language: string;
  companyName: string;
  companyRegistrationNumber: string;
  memberSince: string;
  bio: string;
  phone: string;
  address: string;
  postalCode: string;
  profileImage: string;
  bannerImage: string;
  birthDate: string;
  livesIn: string;
  gender: string;
  nationality: string;
  height: string;
  weight: string;
  zodiacSign: string;
  eyeColor: string;
  skinColor: string;
  married: string;
  children: string;
  customFieldLabel: string;
  customFieldValue: string;
  socialLinks: { platform: string; url: string }[];
  education: { degree: string; institution: string; year: string; fieldOfStudy: string }[];
  news: { title: string; source: string; date: string; url: string; imageUrl: string }[];
  attachments: { title: string; url: string; fileSize: string; fileType: string }[];
  gallery: { url: string }[];
};

function buildCreatorEditForm(name: string, p: CreatorProfile): CreatorEditFields {
  return {
    name,
    designation: p.designation ?? "",
    city: p.city ?? "",
    country: p.country ?? "",
    language: p.language ?? "",
    companyName: p.companyName ?? "",
    companyRegistrationNumber: p.companyRegistrationNumber ?? "",
    memberSince: p.memberSince ?? "",
    bio: p.bio ?? "",
    phone: p.phone ?? "",
    address: p.address ?? "",
    postalCode: p.postalCode ?? "",
    profileImage: p.profileImage ?? "",
    bannerImage: p.bannerImage ?? "",
    birthDate: p.birthDate ?? "",
    livesIn: p.livesIn ?? "",
    gender: p.gender ?? "",
    nationality: p.nationality ?? "",
    height: p.height ?? "",
    weight: p.weight ?? "",
    zodiacSign: p.zodiacSign ?? "",
    eyeColor: p.eyeColor ?? "",
    skinColor: p.skinColor ?? "",
    married: p.married ?? "",
    children: p.children ?? "",
    customFieldLabel: p.customFieldLabel ?? "",
    customFieldValue: p.customFieldValue ?? "",
    socialLinks: p.socialLinks.map((s) => ({ platform: s.platform, url: s.url })),
    education: p.education.map((e) => ({ degree: e.degree, institution: e.institution, year: e.year ?? "", fieldOfStudy: e.fieldOfStudy ?? "" })),
    news: p.news.map((n) => ({ title: n.title, source: n.source ?? "", date: n.date ?? "", url: n.url ?? "", imageUrl: n.imageUrl ?? "" })),
    attachments: p.attachments.map((a) => ({ title: a.title, url: a.url, fileSize: a.fileSize ?? "", fileType: a.fileType ?? "" })),
    gallery: p.gallery.map((g) => ({ url: g.url })),
  };
}

export default function AdminCreatorDetail({ creator: c, onBack, onPatch, onMembershipChanged }: { creator: CreatorDetail; onBack: () => void; onPatch: (userId: string, body: Record<string, unknown>) => Promise<void>; onMembershipChanged: (planId: string) => void }) {
  const [creatorName, setCreatorName] = useState(c.name);
  const [profile, setProfile] = useState(c.profile);
  const p = profile;
  const [busy, setBusy] = useState(false);
  const [projects, setProjects] = useState(c.projects);
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);

  const patch = async (body: Record<string, unknown>) => {
    setBusy(true);
    try {
      await onPatch(c.id, body);
    } finally {
      setBusy(false);
    }
  };

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState<CreatorEditFields>(() => buildCreatorEditForm(creatorName, p));
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");

  const openProfileEdit = () => {
    setProfileForm(buildCreatorEditForm(creatorName, p));
    setProfileError("");
    setEditingProfile(true);
  };

  const saveProfileEdit = async () => {
    setProfileSaving(true);
    setProfileError("");
    try {
      const res = await fetch(`/api/v1/admin/creators/${c.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profileForm.name,
          designation: profileForm.designation,
          city: profileForm.city,
          country: profileForm.country,
          language: profileForm.language,
          companyName: profileForm.companyName,
          companyRegistrationNumber: profileForm.companyRegistrationNumber,
          memberSince: profileForm.memberSince,
          bio: profileForm.bio,
          phone: profileForm.phone,
          address: profileForm.address,
          postalCode: profileForm.postalCode,
          profileImage: profileForm.profileImage,
          bannerImage: profileForm.bannerImage,
          birthDate: profileForm.birthDate,
          livesIn: profileForm.livesIn,
          gender: profileForm.gender,
          nationality: profileForm.nationality,
          height: profileForm.height,
          weight: profileForm.weight,
          zodiacSign: profileForm.zodiacSign,
          eyeColor: profileForm.eyeColor,
          skinColor: profileForm.skinColor,
          married: profileForm.married,
          children: profileForm.children,
          customFieldLabel: profileForm.customFieldLabel,
          customFieldValue: profileForm.customFieldValue,
          socialLinks: profileForm.socialLinks.filter((s) => s.platform.trim() || s.url.trim()),
          education: profileForm.education.filter((e) => e.degree.trim() || e.institution.trim()),
          news: profileForm.news.filter((n) => n.title.trim()),
          attachments: profileForm.attachments.filter((a) => a.url.trim()),
          gallery: profileForm.gallery.filter((g) => g.url.trim()),
        }),
      });
      if (!res.ok) {
        setProfileError("Failed to save changes. Please try again.");
        return;
      }
      setCreatorName(profileForm.name);
      setProfile((prev) => ({
        ...prev,
        designation: profileForm.designation || null,
        city: profileForm.city || null,
        country: profileForm.country || null,
        language: profileForm.language || null,
        companyName: profileForm.companyName || null,
        companyRegistrationNumber: profileForm.companyRegistrationNumber || null,
        memberSince: profileForm.memberSince || null,
        bio: profileForm.bio || null,
        phone: profileForm.phone || null,
        address: profileForm.address || null,
        postalCode: profileForm.postalCode || null,
        profileImage: profileForm.profileImage || null,
        bannerImage: profileForm.bannerImage || null,
        birthDate: profileForm.birthDate || null,
        livesIn: profileForm.livesIn || null,
        gender: profileForm.gender || null,
        nationality: profileForm.nationality || null,
        height: profileForm.height || null,
        weight: profileForm.weight || null,
        zodiacSign: profileForm.zodiacSign || null,
        eyeColor: profileForm.eyeColor || null,
        skinColor: profileForm.skinColor || null,
        married: profileForm.married || null,
        children: profileForm.children || null,
        customFieldLabel: profileForm.customFieldLabel || null,
        customFieldValue: profileForm.customFieldValue || null,
        socialLinks: profileForm.socialLinks.filter((s) => s.platform.trim() || s.url.trim()).map((s, i) => ({ id: `local-${i}`, ...s })),
        education: profileForm.education.filter((e) => e.degree.trim() || e.institution.trim()).map((e, i) => ({ id: `local-${i}`, degree: e.degree, institution: e.institution, year: e.year || null, fieldOfStudy: e.fieldOfStudy || null })),
        news: profileForm.news.filter((n) => n.title.trim()).map((n, i) => ({ id: `local-${i}`, title: n.title, source: n.source || null, date: n.date || null, url: n.url || null, imageUrl: n.imageUrl || null })),
        attachments: profileForm.attachments.filter((a) => a.url.trim()).map((a, i) => ({ id: `local-${i}`, title: a.title, url: a.url, fileSize: a.fileSize || null, fileType: a.fileType || null })),
        gallery: profileForm.gallery.filter((g) => g.url.trim()).map((g, i) => ({ id: `local-${i}`, url: g.url })),
      }));
      setEditingProfile(false);
    } finally {
      setProfileSaving(false);
    }
  };

  const toggleProjectSuspend = async (projectId: string, suspended: boolean, suspendReason?: string) => {
    setBusyProjectId(projectId);
    try {
      const res = await fetch(`/api/v1/admin/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suspended, suspendReason }),
      });
      if (res.ok) {
        setProjects((prev) => prev.map((proj) => proj.id === projectId ? { ...proj, suspended, suspendReason: suspended ? (suspendReason ?? null) : null } : proj));
      }
    } finally {
      setBusyProjectId(null);
    }
  };

  const editProject = async (projectId: string, fields: ProjectEditFields) => {
    setBusyProjectId(projectId);
    const splitList = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
    try {
      const res = await fetch(`/api/v1/admin/projects/${projectId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: fields.title,
          projectType: fields.projectType,
          completionYear: fields.completionYear,
          categories: splitList(fields.categories),
          genres: splitList(fields.genres),
          profileRoles: splitList(fields.profileRoles),
          runtime: fields.runtime,
          country: fields.country,
          language: fields.language,
          city: fields.city,
          synopsis: fields.synopsis,
          titleOriginal: fields.titleOriginal,
          hasOriginalTitle: !!fields.titleOriginal,
          showOriginalTitle: true,
          synopsisOriginal: fields.synopsisOriginal,
          hasOriginalSynopsis: !!fields.synopsisOriginal,
          showOriginalSynopsis: true,
          projectWebsite: fields.projectWebsite,
          posterUrl: fields.posterUrl,
          coverPhotoUrl: fields.coverPhotoUrl,
          trailerUrl: fields.trailerUrl,
          mainProjectUrl: fields.mainProjectUrl,
          socialLinks: fields.socialLinks.filter((s) => s.platform.trim() || s.url.trim()),
          credits: fields.credits.filter((c) => c.role.trim() || c.name.trim()),
          specs: fields.specs.filter((s) => s.key.trim() || s.value.trim()),
          awards: fields.awards.filter((a) => a.festival.trim()),
          accreditations: fields.accreditations.filter((a) => a.organization.trim()),
          news: fields.news.filter((n) => n.newsName.trim()),
          galleryItems: fields.gallery.filter((g) => g.url.trim()).map((g) => ({ type: "link" as const, url: g.url })),
          attachmentItems: fields.attachments.filter((a) => a.url.trim()).map((a) => ({ type: "link" as const, url: a.url, title: a.title, name: a.title })),
          visibility: fields.visibility,
          filePrivacy: fields.filePrivacy,
          filePassword: fields.filePassword,
          downloadPermission: fields.downloadPermission,
        }),
      });
      if (!res.ok) return false;

      const statusLabel = fields.visibility === "public" ? "Public" : fields.visibility === "draft" ? "Draft" : "Private";
      setProjects((prev) => prev.map((proj) => proj.id === projectId ? {
        ...proj,
        title: fields.title,
        titleOriginal: fields.titleOriginal,
        synopsis: fields.synopsis,
        synopsisOriginal: fields.synopsisOriginal,
        type: fields.projectType,
        category: splitList(fields.categories),
        genre: splitList(fields.genres),
        profileRoles: splitList(fields.profileRoles),
        runtime: fields.runtime,
        country: fields.country,
        city: fields.city,
        language: fields.language,
        year: fields.completionYear,
        projectWebsite: fields.projectWebsite,
        posterUrl: fields.posterUrl,
        bannerImage: fields.coverPhotoUrl,
        trailerUrl: fields.trailerUrl,
        screenerUrl: fields.mainProjectUrl,
        status: statusLabel,
        visibility: statusLabel === "Public" ? "Public" : "Private",
        filePrivacy: fields.filePrivacy,
        filePassword: "",
        downloadPermission: fields.downloadPermission,
        credits: fields.credits.filter((c) => c.role.trim() || c.name.trim()),
        specs: fields.specs.filter((s) => s.key.trim() || s.value.trim()),
        awards: fields.awards.filter((a) => a.festival.trim()),
        accreditations: fields.accreditations.filter((a) => a.organization.trim()),
        news: fields.news.filter((n) => n.newsName.trim()),
        attachments: fields.attachments.filter((a) => a.url.trim()),
        socialLinks: fields.socialLinks.filter((s) => s.platform.trim() || s.url.trim()),
        additionalImages: fields.gallery.filter((g) => g.url.trim()).map((g) => g.url),
      } : proj));
      return true;
    } finally {
      setBusyProjectId(null);
    }
  };

  const deleteProject = async (projectId: string, reason?: string) => {
    setBusyProjectId(projectId);
    try {
      const res = await fetch(`/api/v1/admin/projects/${projectId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      if (res.ok) setProjects((prev) => prev.filter((proj) => proj.id !== projectId));
    } finally {
      setBusyProjectId(null);
    }
  };

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
        Back to creators
      </button>

      {/* Header */}
      <div className="glass rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.profileImage || c.image || BLANK_AVATAR}
              alt=""
              className="w-14 h-14 rounded-full object-cover shrink-0 border border-slate-100 dark:border-slate-800"
              onError={(e) => { (e.target as HTMLImageElement).src = BLANK_AVATAR; }}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-black text-slate-800 dark:text-white truncate">{creatorName}</h2>
                {p.isVerified && <span className="text-[10px] font-black uppercase tracking-wide px-2.5 py-1 rounded-full bg-primary/10 text-accent shrink-0">Verified</span>}
                {c.suspended && <span className="text-[10px] font-black uppercase tracking-wide px-2.5 py-1 rounded-full bg-[#e22635]/15 text-[#e22635] shrink-0">Suspended</span>}
                {c.hasOrganizerAccount && <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-slate-400 shrink-0">Also organizer</span>}
              </div>
              <p className="text-xs text-slate-400">@{p.username} &middot; {c.email} &middot; joined {formatDateTime(c.createdAt)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a href={`/creators/${p.username}`} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40 hover:text-accent transition-all">
              View public page
            </a>
            <button
              onClick={() => (editingProfile ? setEditingProfile(false) : openProfileEdit())}
              className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-primary/30 text-accent hover:bg-primary/10 transition-all"
            >
              {editingProfile ? "Close Editor" : "Edit Profile"}
            </button>
            <button
              disabled={busy}
              onClick={() => patch({ suspended: !c.suspended })}
              className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border transition-all disabled:opacity-50 ${c.suspended
                ? "border-[#1cac78]/30 text-[#1cac78] hover:bg-[#1cac78]/10"
                : "border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10"}`}
            >
              {c.suspended ? "Unsuspend" : "Suspend"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[11px] text-slate-500">{c.projectCount} projects &middot; {c.submissionCount} submissions</span>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Membership</span>
            <AdminMembershipEditor
              userId={c.id}
              role="creator"
              currentPlan={c.creatorMembership}
              disabled={busy}
              onChanged={onMembershipChanged}
            />
          </div>

          <SwitchToggle label="Verified" on={p.isVerified} disabled={busy} onClick={() => patch({ isVerified: !p.isVerified })} />
        </div>
      </div>

      {editingProfile && (
        <div className="glass rounded-2xl border border-primary/20 bg-primary/5 p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Profile</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Name</label>
                <input type="text" value={profileForm.name} onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20" />
              </div>
              {([
                ["designation", "Designation"], ["city", "City"], ["country", "Country"], ["language", "Language"],
                ["companyName", "Company Name"], ["companyRegistrationNumber", "Company Reg. No."], ["memberSince", "Member Since"],
              ] as const).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">{label}</label>
                  <input type="text" value={profileForm[key]} onChange={(e) => setProfileForm((f) => ({ ...f, [key]: e.target.value }))} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20" />
                </div>
              ))}
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Bio</label>
                <textarea rows={2} value={profileForm.bio} onChange={(e) => setProfileForm((f) => ({ ...f, bio: e.target.value }))} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 resize-none" />
              </div>
            </div>
          </div>

          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Contact</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {([["phone", "Phone"], ["address", "Address"], ["postalCode", "Postal Code"], ["profileImage", "Profile Image URL"], ["bannerImage", "Banner Image URL"]] as const).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">{label}</label>
                  <input type="text" value={profileForm[key]} onChange={(e) => setProfileForm((f) => ({ ...f, [key]: e.target.value }))} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20" />
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Personal Details</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {([
                ["birthDate", "Birth Date"], ["livesIn", "Lives In"], ["gender", "Gender"], ["nationality", "Nationality"],
                ["height", "Height"], ["weight", "Weight"], ["zodiacSign", "Zodiac Sign"], ["eyeColor", "Eye Color"],
                ["skinColor", "Skin Color"], ["married", "Married"], ["children", "Children"],
                ["customFieldLabel", "Custom Field Label"], ["customFieldValue", "Custom Field Value"],
              ] as const).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">{label}</label>
                  <input type="text" value={profileForm[key]} onChange={(e) => setProfileForm((f) => ({ ...f, [key]: e.target.value }))} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20" />
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Education</p>
            <AdminListEditor
              items={profileForm.education}
              fields={[{ key: "degree", label: "Degree" }, { key: "institution", label: "Institution" }, { key: "year", label: "Year" }, { key: "fieldOfStudy", label: "Field of Study" }]}
              onChange={(education) => setProfileForm((f) => ({ ...f, education }))}
              addLabel="Add Education"
              emptyRow={{ degree: "", institution: "", year: "", fieldOfStudy: "" }}
            />
          </div>

          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Social Links</p>
            <AdminListEditor
              items={profileForm.socialLinks}
              fields={[{ key: "platform", label: "Platform" }, { key: "url", label: "URL" }]}
              onChange={(socialLinks) => setProfileForm((f) => ({ ...f, socialLinks }))}
              addLabel="Add Social Link"
              emptyRow={{ platform: "", url: "" }}
            />
          </div>

          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">News Coverage</p>
            <AdminListEditor
              items={profileForm.news}
              fields={[{ key: "title", label: "Headline", wide: true }, { key: "source", label: "Source" }, { key: "url", label: "URL" }, { key: "date", label: "Date" }, { key: "imageUrl", label: "Image URL" }]}
              onChange={(news) => setProfileForm((f) => ({ ...f, news }))}
              addLabel="Add News Item"
              emptyRow={{ title: "", source: "", date: "", url: "", imageUrl: "" }}
            />
          </div>

          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Attachments</p>
            <AdminListEditor
              items={profileForm.attachments}
              fields={[{ key: "title", label: "Title" }, { key: "url", label: "URL" }, { key: "fileSize", label: "File Size" }, { key: "fileType", label: "File Type" }]}
              onChange={(attachments) => setProfileForm((f) => ({ ...f, attachments }))}
              addLabel="Add Attachment"
              emptyRow={{ title: "", url: "", fileSize: "", fileType: "" }}
            />
          </div>

          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Gallery</p>
            <AdminListEditor
              items={profileForm.gallery}
              fields={[{ key: "url", label: "Image URL", wide: true }]}
              onChange={(gallery) => setProfileForm((f) => ({ ...f, gallery }))}
              addLabel="Add Image"
              emptyRow={{ url: "" }}
            />
          </div>

          {profileError && <p className="text-[11px] font-bold text-[#e22635]">{profileError}</p>}
          <div className="flex items-center gap-2 justify-end">
            <button type="button" onClick={() => setEditingProfile(false)} className="text-[11px] font-bold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
              Cancel
            </button>
            <button type="button" disabled={profileSaving} onClick={saveProfileEdit} className="text-[11px] font-bold px-4 py-1.5 rounded-lg bg-primary text-white hover:bg-primary/90 transition-all disabled:opacity-50">
              {profileSaving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </div>
      )}

      {!editingProfile && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Section title="Profile">
          <Row label="Designation" value={p.designation || "—"} />
          <Row label="City" value={p.city || "—"} />
          <Row label="Country" value={p.country || "—"} />
          <Row label="Language" value={p.language || "—"} />
          <Row label="Company Name" value={p.companyName || "—"} />
          <Row label="Company Reg. No." value={p.companyRegistrationNumber || "—"} />
          <Row label="Member Since" value={p.memberSince || "—"} />
          <Row label="Bio" value={p.bio || "—"} />
        </Section>

        <Section title="Contact">
          <Row label="Phone" value={p.phone || c.phone || "—"} />
          <Row label="Address" value={p.address || "—"} />
          <Row label="Postal Code" value={p.postalCode || "—"} />
        </Section>

        <Section title="Personal Details">
          <Row label="Birth Date" value={p.birthDate || "—"} />
          <Row label="Lives In" value={p.livesIn || "—"} />
          <Row label="Gender" value={p.gender || "—"} />
          <Row label="Nationality" value={p.nationality || "—"} />
          <Row label="Height" value={p.height || "—"} />
          <Row label="Weight" value={p.weight || "—"} />
          <Row label="Zodiac Sign" value={p.zodiacSign || "—"} />
          <Row label="Eye Color" value={p.eyeColor || "—"} />
          <Row label="Skin Color" value={p.skinColor || "—"} />
          <Row label="Married" value={p.married || "—"} />
          <Row label="Children" value={p.children || "—"} />
          {p.customFieldLabel && <Row label={p.customFieldLabel} value={p.customFieldValue || "—"} />}
        </Section>

        <Section title="Education" count={p.education.length}>
          {p.education.length ? (
            <div className="space-y-2">
              {p.education.map((e) => (
                <div key={e.id} className="text-xs border-b border-slate-100 dark:border-slate-800/60 last:border-0 pb-2 last:pb-0">
                  <p className="font-bold text-slate-800 dark:text-white">{e.degree} &middot; {e.institution}</p>
                  <p className="text-slate-400">{[e.fieldOfStudy, e.year].filter(Boolean).join(" · ") || "—"}</p>
                </div>
              ))}
            </div>
          ) : <Empty />}
        </Section>

        <Section title="Social Links" count={p.socialLinks.length}>
          {p.socialLinks.length ? (
            <div className="space-y-2">
              {p.socialLinks.map((s) => <Row key={s.id} label={s.platform} value={s.url} />)}
            </div>
          ) : <Empty />}
        </Section>

        <Section title="News Coverage" count={p.news.length}>
          {p.news.length ? (
            <div className="space-y-2">
              {p.news.map((n) => (
                <div key={n.id} className="text-xs border-b border-slate-100 dark:border-slate-800/60 last:border-0 pb-2 last:pb-0">
                  <p className="font-bold text-slate-800 dark:text-white">{n.title}</p>
                  <p className="text-slate-400">{n.source || "—"} {n.url && <>&middot; {n.url}</>}</p>
                </div>
              ))}
            </div>
          ) : <Empty />}
        </Section>

        <Section title="Attachments" count={p.attachments.length}>
          {p.attachments.length ? (
            <div className="space-y-2">
              {p.attachments.map((a) => <Row key={a.id} label={a.title} value={<a href={a.url} target="_blank" rel="noopener noreferrer" className="text-accent">Open</a>} />)}
            </div>
          ) : <Empty />}
        </Section>

        <Section title="Gallery" count={p.gallery.length}>
          {p.gallery.length ? (
            <div className="flex flex-wrap gap-2">
              {p.gallery.map((g) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={g.id} src={g.url} alt="" className="w-16 h-16 rounded-lg object-cover border border-slate-100 dark:border-slate-800" />
              ))}
            </div>
          ) : <Empty />}
        </Section>
      </div>
      )}

      <div>
        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-3">
          Projects <span className="text-slate-300 dark:text-slate-600">({projects.length})</span>
        </h3>
        {projects.length ? (
          <div className="space-y-3">
            {projects.map((proj) => (
              <ProjectCard
                key={proj.id}
                project={proj}
                busy={busyProjectId === proj.id}
                onToggleSuspend={(suspended, reason) => toggleProjectSuspend(proj.id, suspended, reason)}
                onEdit={(fields) => editProject(proj.id, fields)}
                onDelete={(reason) => deleteProject(proj.id, reason)}
              />
            ))}
          </div>
        ) : (
          <div className="glass rounded-xl p-8 text-center text-sm text-slate-500">No projects uploaded yet.</div>
        )}
      </div>
    </div>
  );
}
