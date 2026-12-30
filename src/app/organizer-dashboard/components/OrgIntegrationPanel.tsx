"use client";

import { useEffect, useState } from "react";

interface IntegrationItem {
  id: "ga4MeasurementId" | "metaPixelId" | "googleAdsId";
  name: string;
  desc: string;
  placeholder: string;
}

const INTEGRATIONS: IntegrationItem[] = [
  { id: "ga4MeasurementId", name: "Google Analytics 4", desc: "Monitor traffic, organic referral paths, and visitor analytics.", placeholder: "G-XXXXXXXXXX" },
  { id: "metaPixelId", name: "Meta Pixel (Facebook)", desc: "Track conversions for Facebook & Instagram ad campaigns.", placeholder: "Pixel ID (e.g. 1234567890)" },
  { id: "googleAdsId", name: "Google Ads Tracking", desc: "Measure conversion outcomes from paid Google search or banner ads.", placeholder: "AW-XXXXXXXXXX" },
];

type TrackingData = {
  ga4MeasurementId: string;
  metaPixelId: string;
  googleAdsId: string;
  customTrackingScript: string;
};

export default function OrgIntegrationPanel() {
  const [data, setData] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const [scriptDraft, setScriptDraft] = useState("");
  const [savingScript, setSavingScript] = useState(false);
  const [scriptSaved, setScriptSaved] = useState(false);

  useEffect(() => {
    fetch("/api/v1/organizer/tracking-integrations")
      .then((r) => r.json())
      .then((json) => {
        const d: TrackingData = json.data ?? { ga4MeasurementId: "", metaPixelId: "", googleAdsId: "", customTrackingScript: "" };
        setData(d);
        setScriptDraft(d.customTrackingScript);
      })
      .catch(() => setData({ ga4MeasurementId: "", metaPixelId: "", googleAdsId: "", customTrackingScript: "" }))
      .finally(() => setLoading(false));
  }, []);

  const patch = async (body: Record<string, string | null>) => {
    const res = await fetch("/api/v1/organizer/tracking-integrations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't save. Please try again.");
    return json.data as TrackingData;
  };

  const handleConnect = async (id: IntegrationItem["id"]) => {
    const value = (draftValues[id] ?? "").trim();
    if (!value) return;
    setBusyId(id);
    setError("");
    try {
      const next = await patch({ [id]: value });
      setData(next);
      setSavedId(id);
      setTimeout(() => setSavedId(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDisconnect = async (id: IntegrationItem["id"]) => {
    setBusyId(id);
    setError("");
    try {
      const next = await patch({ [id]: null });
      setData(next);
      setDraftValues((p) => ({ ...p, [id]: "" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveScripts = async () => {
    setSavingScript(true);
    setError("");
    try {
      const next = await patch({ customTrackingScript: scriptDraft });
      setData(next);
      setScriptSaved(true);
      setTimeout(() => setScriptSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save. Please try again.");
    } finally {
      setSavingScript(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass rounded-lg p-6">
        <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-1">Tracking Integrations</h2>
        <p className="text-sm text-slate-400 mb-6">Install measurement tags and analytics script IDs to track performance marketing conversion metrics.</p>

        {error && (
          <div className="mb-5 flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400 bg-red-500/5 border border-red-500/20 rounded-lg px-3.5 py-3">
            <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 rounded-xl border border-slate-100 dark:border-slate-800 animate-pulse bg-slate-50 dark:bg-slate-900/40" />
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {INTEGRATIONS.map((item) => {
              const connected = !!data?.[item.id];
              const draft = draftValues[item.id] ?? "";
              const busy = busyId === item.id;
              return (
                <div key={item.id} className="border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-slate-850 dark:text-white">{item.name}</h3>
                      {connected && (
                        <span className="text-[9px] font-black bg-[#1cac78]/10 text-[#1cac78] px-2 py-0.5 rounded uppercase">Connected</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-450 leading-relaxed max-w-lg">{item.desc}</p>
                  </div>

                  <div className="w-full md:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                    <input
                      type="text"
                      placeholder={item.placeholder}
                      value={connected ? data![item.id] : draft}
                      onChange={(e) => setDraftValues((p) => ({ ...p, [item.id]: e.target.value }))}
                      disabled={connected || busy}
                      className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-850 dark:text-white focus:outline-none focus:border-primary min-w-[200px] disabled:opacity-60"
                    />

                    {connected ? (
                      <button
                        onClick={() => handleDisconnect(item.id)}
                        disabled={busy}
                        className="btn-ghost text-xs border border-red-500/20 text-red-500 hover:bg-red-500/5 px-4 py-2 shrink-0 font-bold disabled:opacity-50"
                      >
                        {busy ? "Disconnecting…" : "Disconnect"}
                      </button>
                    ) : (
                      <button
                        onClick={() => handleConnect(item.id)}
                        disabled={!draft.trim() || busy}
                        className="btn-red text-xs px-5 py-2 shrink-0 disabled:opacity-50"
                      >
                        {savedId === item.id ? "Connected!" : busy ? "Connecting…" : "Connect Tag"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Custom script section */}
        <div className="border-t border-slate-100 dark:border-slate-800/80 pt-6 mt-6 space-y-4">
          <div>
            <h3 className="font-bold text-sm text-slate-800 dark:text-white">Custom Tracking Scripts</h3>
            <p className="text-xs text-slate-400 mt-0.5">Embed custom container tags, affiliate pixels, or custom CSS header scripts.</p>
          </div>
          <div className="space-y-3">
            <textarea
              rows={4}
              value={scriptDraft}
              onChange={(e) => setScriptDraft(e.target.value)}
              disabled={loading}
              placeholder={`<!-- Paste your custom tracking snippet here, e.g. Hotjar or custom pixel -->\n<script>\n  // script body\n</script>`}
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-850 dark:text-white focus:outline-none disabled:opacity-60"
            />
            <div className="flex justify-end">
              <button onClick={handleSaveScripts} disabled={loading || savingScript} className="btn-red text-xs px-5 py-2 disabled:opacity-50">
                {scriptSaved ? "Saved!" : savingScript ? "Saving…" : "Save Scripts"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
