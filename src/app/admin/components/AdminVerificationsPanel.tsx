"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { type Status, StatusTabs, QueueCard } from "./reviewQueueShared";

// Lets AdminDashboardClient's sidebar "Verifications" badge refresh the
// moment a request is approved/rejected from any of the four queues below,
// instead of only on next navigation — mirrors SUPPORT_TICKETS_UPDATED_EVENT.
export const VERIFICATIONS_UPDATED_EVENT = "verificationsUpdated";

// ─── Creator identity queue ────────────────────────────────────────────────

type CreatorRequest = {
  id: string;
  userId: string;
  idProofUrl: string;
  idProofFilename: string | null;
  pastWorkName: string | null;
  pastWorkAttachmentUrl: string | null;
  contactInfo: string | null;
  pastWorkLinks: string[] | null;
  status: Status;
  reviewNote: string | null;
  submittedAt: string;
  user: { id: string; name: string; email: string; image: string | null; creatorProfile: { username: string; profileImage: string | null } | null };
};

function CreatorIdentityQueue() {
  const [items, setItems] = useState<CreatorRequest[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | Status>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    fetch(`/api/v1/admin/verifications/creators?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setItems(null);
          setLoadError(json?.error?.message ?? "Could not load creator verification requests.");
          return;
        }
        setItems(json.data);
      })
      .catch(() => {
        setItems(null);
        setLoadError("Could not load creator verification requests.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const review = async (id: string, status: "approved" | "rejected", reviewNote?: string) => {
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/verifications/creators/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reviewNote: reviewNote || undefined }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setItems((prev) => prev?.map((i) => (i.id === id ? { ...i, status, reviewNote: reviewNote || null } : i)) ?? prev);
        window.dispatchEvent(new Event(VERIFICATIONS_UPDATED_EVENT));
      } else {
        setActionError(json?.error?.message ?? "Could not update creator verification.");
      }
    } catch {
      setActionError("Could not update creator verification.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <StatusTabs value={statusFilter} onChange={setStatusFilter} />
      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}
      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={4} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !items || items.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No creator verification requests here.</div>
      ) : (
        <div className="space-y-3">
          {items.map((i) => (
            <QueueCard
              key={i.id}
              avatar={i.user.creatorProfile?.profileImage || i.user.image}
              title={i.user.name}
              subtitle={i.user.creatorProfile?.username ? `@${i.user.creatorProfile.username} · ${i.user.email}` : i.user.email}
              meta={[i.contactInfo ? `Contact: ${i.contactInfo}` : "", i.pastWorkName ? `Past work: ${i.pastWorkName}` : ""].filter(Boolean).join(" · ") || undefined}
              status={i.status}
              submittedAt={i.submittedAt}
              reviewNote={i.reviewNote}
              proofs={[
                { label: i.idProofFilename || "ID Proof", url: i.idProofUrl },
                ...(i.pastWorkAttachmentUrl ? [{ label: "Past Work Attachment", url: i.pastWorkAttachmentUrl }] : []),
                ...(i.pastWorkLinks ?? []).map((url, idx) => ({ label: `Past Work Link ${idx + 1}`, url })),
              ]}
              busy={busyId === i.id}
              onApprove={() => review(i.id, "approved")}
              onReject={(note) => review(i.id, "rejected", note)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Organizer identity queue ───────────────────────────────────────────────

type OrganizerRequest = {
  id: string;
  userId: string;
  idProofUrl: string;
  idProofFilename: string | null;
  pastWorkName: string | null;
  pastWorkAttachmentUrl: string | null;
  contactInfo: string | null;
  pastWorkLinks: string[] | null;
  status: Status;
  reviewNote: string | null;
  submittedAt: string;
  user: { id: string; name: string; email: string; image: string | null; organizerProfile: { orgName: string | null; profileImage: string | null } | null };
};

function OrganizerIdentityQueue() {
  const [items, setItems] = useState<OrganizerRequest[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | Status>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    fetch(`/api/v1/admin/verifications/organizers?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setItems(null);
          setLoadError(json?.error?.message ?? "Could not load organizer verification requests.");
          return;
        }
        setItems(json.data);
      })
      .catch(() => {
        setItems(null);
        setLoadError("Could not load organizer verification requests.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const review = async (id: string, status: "approved" | "rejected", reviewNote?: string) => {
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/verifications/organizers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reviewNote: reviewNote || undefined }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setItems((prev) => prev?.map((i) => (i.id === id ? { ...i, status, reviewNote: reviewNote || null } : i)) ?? prev);
        window.dispatchEvent(new Event(VERIFICATIONS_UPDATED_EVENT));
      } else {
        setActionError(json?.error?.message ?? "Could not update organizer verification.");
      }
    } catch {
      setActionError("Could not update organizer verification.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <StatusTabs value={statusFilter} onChange={setStatusFilter} />
      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}
      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={4} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !items || items.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No organizer identity requests here.</div>
      ) : (
        <div className="space-y-3">
          {items.map((i) => (
            <QueueCard
              key={i.id}
              avatar={i.user.organizerProfile?.profileImage || i.user.image}
              title={i.user.organizerProfile?.orgName || i.user.name}
              subtitle={i.user.email}
              meta={[i.contactInfo ? `Contact: ${i.contactInfo}` : "", i.pastWorkName ? `Past festival: ${i.pastWorkName}` : ""].filter(Boolean).join(" · ") || undefined}
              status={i.status}
              submittedAt={i.submittedAt}
              reviewNote={i.reviewNote}
              proofs={[
                { label: i.idProofFilename || "ID Proof", url: i.idProofUrl },
                ...(i.pastWorkAttachmentUrl ? [{ label: "Past Work Attachment", url: i.pastWorkAttachmentUrl }] : []),
                ...(i.pastWorkLinks ?? []).map((url, idx) => ({ label: `Past Work Link ${idx + 1}`, url })),
              ]}
              busy={busyId === i.id}
              onApprove={() => review(i.id, "approved")}
              onReject={(note) => review(i.id, "rejected", note)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Physical-event (venue) queue ───────────────────────────────────────────

type VenueRequest = {
  id: string;
  festivalId: string;
  venueNameAddress: string;
  contactInfo: string;
  pastEventHistory: string | null;
  websiteOrSocial: string | null;
  eventMode: string;
  streamingPlatform: string | null;
  platformLinks: { url: string; assignedDates?: string[] }[] | null;
  proofDocs: { url: string; filename: string | null }[];
  pastEventDocs: { url: string; filename: string | null }[] | null;
  websiteLinks: string[] | null;
  status: Status;
  reviewNote: string | null;
  submittedAt: string;
  festival: { id: string; slug: string; name: string; logo: string | null; organizer: { id: string; name: string; email: string } };
};

function VenueQueue() {
  const [items, setItems] = useState<VenueRequest[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | Status>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    fetch(`/api/v1/admin/verifications/venue?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setItems(null);
          setLoadError(json?.error?.message ?? "Could not load festival verification requests.");
          return;
        }
        setItems(json.data);
      })
      .catch(() => {
        setItems(null);
        setLoadError("Could not load festival verification requests.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const review = async (festivalId: string, id: string, status: "approved" | "rejected", reviewNote?: string) => {
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch("/api/v1/admin/festivals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ festivalId, venueVerificationStatus: status, venueVerificationNote: reviewNote || undefined }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setItems((prev) => prev?.map((i) => (i.id === id ? { ...i, status, reviewNote: reviewNote || null } : i)) ?? prev);
        window.dispatchEvent(new Event(VERIFICATIONS_UPDATED_EVENT));
      } else {
        setActionError(json?.error?.message ?? "Could not update festival verification.");
      }
    } catch {
      setActionError("Could not update festival verification.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <StatusTabs value={statusFilter} onChange={setStatusFilter} />
      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}
      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={4} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !items || items.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No festival (physical / online) verification requests here.</div>
      ) : (
        <div className="space-y-3">
          {items.map((i) => (
            <QueueCard
              key={i.id}
              avatar={i.festival.logo}
              title={i.festival.name}
              subtitle={`${i.festival.organizer.name} · ${i.festival.organizer.email}`}
              meta={[
                i.eventMode === "online"
                  ? `Online · ${i.streamingPlatform === "external" ? "External streaming platform" : "BoxOfficeZone built-in player"}`
                  : "Physical",
                i.venueNameAddress,
                `Contact: ${i.contactInfo}`,
                i.pastEventHistory,
              ].filter(Boolean).join(" · ")}
              status={i.status}
              submittedAt={i.submittedAt}
              reviewNote={i.reviewNote}
              proofs={[
                ...i.proofDocs.map((d, idx) => ({ label: d.filename || `Proof of Venue ${idx + 1}`, url: d.url })),
                ...(i.platformLinks ?? []).map((l, idx) => ({ label: `Platform Access Link ${idx + 1}`, url: l.url })),
                ...(i.pastEventDocs ?? []).map((d, idx) => ({ label: d.filename || `Past Festival History ${idx + 1}`, url: d.url })),
                ...(i.websiteLinks?.length ? i.websiteLinks : i.websiteOrSocial ? [i.websiteOrSocial] : []).map((url, idx) => ({ label: `Website / Social ${idx + 1}`, url })),
              ]}
              busy={busyId === i.id}
              onApprove={() => review(i.festivalId, i.id, "approved")}
              onReject={(note) => review(i.festivalId, i.id, "rejected", note)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Accreditation queue ─────────────────────────────────────────────────────

type AccreditationRequest = {
  id: string;
  festivalId: string;
  accreditationTypes: string[];
  status: Status;
  reviewNote: string | null;
  submittedAt: string;
  proofs: { id: string; name: string; documentUrl: string | null }[];
  festival: { id: string; slug: string; name: string; logo: string | null; organizer: { id: string; name: string; email: string } };
};

function AccreditationQueue() {
  const [items, setItems] = useState<AccreditationRequest[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | Status>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    fetch(`/api/v1/admin/verifications/accreditation?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setItems(null);
          setLoadError(json?.error?.message ?? "Could not load accreditation verification requests.");
          return;
        }
        setItems(json.data);
      })
      .catch(() => {
        setItems(null);
        setLoadError("Could not load accreditation verification requests.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const review = async (id: string, status: "approved" | "rejected", reviewNote?: string) => {
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/verifications/accreditation/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reviewNote: reviewNote || undefined }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setItems((prev) => prev?.map((i) => (i.id === id ? { ...i, status, reviewNote: reviewNote || null } : i)) ?? prev);
        window.dispatchEvent(new Event(VERIFICATIONS_UPDATED_EVENT));
      } else {
        setActionError(json?.error?.message ?? "Could not update accreditation verification.");
      }
    } catch {
      setActionError("Could not update accreditation verification.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <StatusTabs value={statusFilter} onChange={setStatusFilter} />
      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}
      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={4} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !items || items.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No accreditation verification requests here.</div>
      ) : (
        <div className="space-y-3">
          {items.map((i) => (
            <QueueCard
              key={i.id}
              avatar={i.festival.logo}
              title={i.festival.name}
              subtitle={`${i.festival.organizer.name} · ${i.festival.organizer.email}`}
              meta={i.accreditationTypes.length ? `Requested: ${i.accreditationTypes.join(", ")}` : undefined}
              status={i.status}
              submittedAt={i.submittedAt}
              reviewNote={i.reviewNote}
              proofs={i.proofs.map((p) => ({ label: p.name, url: p.documentUrl }))}
              busy={busyId === i.id}
              onApprove={() => review(i.id, "approved")}
              onReject={(note) => review(i.id, "rejected", note)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Top-level panel: Organizer / Creator, each with its own sub-queues ─────

type TopTab = "organizer" | "creator";
type OrgSubTab = "identity" | "physical" | "accreditation";

export default function AdminVerificationsPanel() {
  const [topTab, setTopTab] = useState<TopTab>("organizer");
  const [orgSubTab, setOrgSubTab] = useState<OrgSubTab>("identity");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Verifications</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Review and approve identity, physical-event, and accreditation verification requests. Each queue is reviewed independently.
        </p>
      </div>

      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
        {([
          { id: "organizer" as const, label: "Organizer" },
          { id: "creator" as const, label: "Creator" },
        ]).map((t, i) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTopTab(t.id)}
            className={`px-5 py-2.5 text-sm font-bold transition-all whitespace-nowrap ${i > 0 ? "border-l border-slate-200 dark:border-slate-700" : ""} ${topTab === t.id
              ? "bg-primary text-white"
              : "bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {topTab === "organizer" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {([
              { id: "identity" as const, label: "Identity Verification", desc: "Applies to all event types — required for Public / Creator Profile visibility." },
              { id: "physical" as const, label: "Festival Verification", desc: "Per festival — required for Physical and Online events." },
              { id: "accreditation" as const, label: "Event Accreditation", desc: "Per festival — official accreditation badges (Academy Award, BAFTA, FIAPF, etc.)." },
            ]).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setOrgSubTab(t.id)}
                title={t.desc}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-all ${orgSubTab === t.id
                  ? "bg-primary/10 border-primary/40 text-accent"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {orgSubTab === "identity" && <OrganizerIdentityQueue />}
          {orgSubTab === "physical" && <VenueQueue />}
          {orgSubTab === "accreditation" && <AccreditationQueue />}
        </div>
      ) : (
        <div className="space-y-5">
          <p className="text-xs text-slate-400">Identity Verification — required for a creator&apos;s projects to be Public or Festival-visible.</p>
          <CreatorIdentityQueue />
        </div>
      )}
    </div>
  );
}
