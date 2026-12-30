"use client";

import { panelJson, usePanelRequest } from "@/hooks/usePanelRequest";
import { PanelLoadingState } from "@/components/dashboard/WorkspaceAccessLoader";

import { useState } from "react";
import MediaField from "./MediaField";
import { IMAGE_SPECS } from "@/lib/image-upload";
import { MembershipBadge } from "@/components/MembershipBadge";
import { MEMBERSHIP_BADGE_ICONS } from "@/lib/membership-badge-icons";
import { invalidateMembershipBadgeConfig } from "@/lib/useMembershipBadgeConfig";

type TierRow = {
  tier: "pro" | "premium";
  label: string;
  iconKey: string;
  accentColor: string;
  badgeImageUrl: string | null;
};

const TIER_LABEL: Record<"pro" | "premium", string> = { pro: "Pro", premium: "Premium" };

function TierEditor({ row, onSaved }: { row: TierRow; onSaved: () => void }) {
  const [label, setLabel] = useState(row.label);
  const [iconKey, setIconKey] = useState(row.iconKey);
  const [accentColor, setAccentColor] = useState(row.accentColor);
  const [badgeImageUrl, setBadgeImageUrl] = useState(row.badgeImageUrl ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const hasImage = badgeImageUrl.trim().length > 0;

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/membership-badges", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tier: row.tier,
          label: label.trim(),
          iconKey,
          accentColor,
          badgeImageUrl: hasImage ? badgeImageUrl : null,
        }),
      });
      if (res.ok) {
        invalidateMembershipBadgeConfig();
        onSaved();
      } else {
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/membership-badges", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier: row.tier, reset: true }),
      });
      if (res.ok) {
        invalidateMembershipBadgeConfig();
        onSaved();
      } else {
        setError("Failed to reset.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-black text-slate-900 dark:text-white">{TIER_LABEL[row.tier]}</h3>
        <button onClick={reset} disabled={saving} className="text-[11px] font-bold text-slate-400 hover:text-red-500 transition-colors disabled:opacity-50">
          Reset to Default
        </button>
      </div>

      {/* Live preview — a couple of representative contexts */}
      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 p-4 space-y-3">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide">Preview</p>
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Navbar dropdown</span>
          <BadgePreview label={label} iconKey={iconKey} accentColor={accentColor} badgeImageUrl={hasImage ? badgeImageUrl : null} size="sm" />
        </div>
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Card corner</span>
          <BadgePreview label={label} iconKey={iconKey} accentColor={accentColor} badgeImageUrl={hasImage ? badgeImageUrl : null} size="md" />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Label</label>
        <input
          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={40}
          disabled={hasImage}
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Icon</label>
        <div className="grid grid-cols-7 gap-2">
          {Object.entries(MEMBERSHIP_BADGE_ICONS).map(([key, icon]) => (
            <button
              key={key}
              type="button"
              disabled={hasImage}
              onClick={() => setIconKey(key)}
              title={icon.label}
              className={`aspect-square rounded-lg border-2 flex items-center justify-center transition-colors disabled:opacity-40 ${
                iconKey === key ? "border-primary bg-primary/10" : "border-slate-200 dark:border-slate-700 hover:border-slate-350 dark:hover:border-slate-500"
              }`}
              style={{ color: accentColor }}
            >
              <svg width={16} height={16} viewBox="0 0 24 24"><path d={icon.path} fill="currentColor" /></svg>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Color</label>
        <div className="flex items-center gap-2">
          <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} disabled={hasImage} className="w-9 h-9 rounded border-none cursor-pointer bg-transparent disabled:opacity-40" />
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 uppercase">{accentColor}</span>
        </div>
      </div>

      <MediaField
        label="Custom Badge Image (optional — replaces the icon/label/color pill entirely)"
        value={badgeImageUrl}
        onChange={setBadgeImageUrl}
        accept="image/*"
        imageSpec={IMAGE_SPECS.generic}
        urlPlaceholder="https://.../badge.png"
        error=""
        onError={setError}
      />
      {hasImage && (
        <button type="button" onClick={() => setBadgeImageUrl("")} className="text-[11px] font-bold text-red-500 hover:underline -mt-3">
          Remove image, use the icon/label/color pill instead
        </button>
      )}

      {error && <p className="text-xs text-red-500">{error}</p>}

      <button
        onClick={save}
        disabled={saving || !label.trim()}
        className="w-full py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all disabled:opacity-60"
      >
        {saving ? "Saving..." : "Save Changes"}
      </button>
    </div>
  );
}

// A local render mirroring MembershipBadge.tsx's visuals, driven by the
// panel's own in-progress (unsaved) draft state — the real MembershipBadge
// component reads from the server/cache, which wouldn't reflect edits
// until after Save, so the live preview needs its own tiny renderer.
function BadgePreview({
  label, iconKey, accentColor, badgeImageUrl, size,
}: { label: string; iconKey: string; accentColor: string; badgeImageUrl: string | null; size: "sm" | "md" }) {
  const h = size === "sm" ? 18 : 20;
  const iconSize = 10;
  if (badgeImageUrl) {
    const w = size === "sm" ? 42 : 46;
    return (
      <span className="inline-flex items-center justify-center shrink-0" style={{ width: w, height: h }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={badgeImageUrl} alt={label} className="max-w-full max-h-full object-contain" />
      </span>
    );
  }
  const path = MEMBERSHIP_BADGE_ICONS[iconKey]?.path ?? MEMBERSHIP_BADGE_ICONS.bolt.path;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full shrink-0 max-w-[160px]"
      style={{ height: h, paddingLeft: 6, paddingRight: 6, color: accentColor, backgroundColor: `${accentColor}14`, border: `1px solid ${accentColor}66` }}
    >
      <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" className="shrink-0"><path d={path} fill="currentColor" /></svg>
      <span className="truncate font-bold" style={{ fontSize: 9, letterSpacing: "0.06em" }}>{(label || "—").toUpperCase()}</span>
    </span>
  );
}

export default function AdminMembershipBadgesPanel() {
  const [rows, setRows] = useState<TierRow[] | null>(null);

  const { loading, reload: load } = usePanelRequest("mount", async signal => {
    const json = await panelJson("/api/v1/admin/membership-badges", signal);
    if (signal.aborted) return;
    setRows(json.data ?? []);
  }, () => setRows([]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">Membership Badges</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Customize how the Pro and Premium badges look everywhere they appear — icon, label, color, or replace the whole badge with your own image. Free/Standard never shows a badge.
        </p>
      </div>

      {loading || !rows ? (
        <PanelLoadingState label="Loading membership badges…" subtitle="Loading Standard, Pro, and Premium badge artwork" rows={3} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {rows.map((r) => (
            <TierEditor key={JSON.stringify([r.tier, r.label, r.iconKey, r.accentColor, r.badgeImageUrl])} row={r} onSaved={load} />
          ))}
        </div>
      )}

      <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 p-5">
        <p className="text-xs font-black text-slate-400 uppercase tracking-wide mb-2">Live — as it renders on the site right now</p>
        <div className="flex items-center gap-4">
          <MembershipBadge membership="Pro" size="md" />
          <MembershipBadge membership="Premium" size="md" />
        </div>
      </div>
    </div>
  );
}
