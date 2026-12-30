"use client";

import { useEffect, useState } from "react";
import { ShieldAlert, Lock, Link2, Upload, Database, Coins, CheckCircle2, Trash2 } from "lucide-react";

type Tab = "fraud" | "security" | "affiliates" | "import" | "currency" | "backup";

type FraudSignal = { id: string; kind: string; severity: string; score: number; subjectLabel: string; detail: string; status: string };
type BlockedIp = { ip: string; reason: string; blockedBy: string; blockedAt: string; expiresAt: string | null };
type AffiliateRow = { code: string; partnerName: string; partnerEmail: string; commissionPct: number; clicks: number; conversions: number; earnedUsd: number; active: boolean };

export default function AdminOperationsSuitePanel({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const [tab, setTab] = useState<Tab>("fraud");
  const [notice, setNotice] = useState("");

  // Fraud
  const [fraud, setFraud] = useState<FraudSignal[]>([]);
  // Security
  const [currentIp, setCurrentIp] = useState("");
  const [encReady, setEncReady] = useState(false);
  const [blockedIps, setBlockedIps] = useState<BlockedIp[]>([]);
  const [newIp, setNewIp] = useState("");
  const [newIpReason, setNewIpReason] = useState("");
  // Affiliates
  const [affiliates, setAffiliates] = useState<AffiliateRow[]>([]);
  const [affCode, setAffCode] = useState("");
  const [affName, setAffName] = useState("");
  const [affEmail, setAffEmail] = useState("");
  const [affPct, setAffPct] = useState(10);
  // Bulk Import
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<string>("");
  // Multi-currency pricing
  const [currencies, setCurrencies] = useState<string[]>([]);
  const [currOverrides, setCurrOverrides] = useState<Record<string, Record<string, number>>>({});
  // Backup
  const [backupCheckResult, setBackupCheckResult] = useState("");

  const loadTab = async (t: Tab) => {
    setNotice("");
    if (t === "fraud") {
      const r = await fetch("/api/v1/admin/fraud").then((x) => x.json()).catch(() => null);
      setFraud(Array.isArray(r?.data) ? r.data : []);
    } else if (t === "security" && isSuperAdmin) {
      const r = await fetch("/api/v1/admin/ip-security").then((x) => x.json()).catch(() => null);
      setCurrentIp(r?.data?.currentIp ?? "");
      setEncReady(Boolean(r?.data?.encryptionConfigured));
      setBlockedIps(Array.isArray(r?.data?.blockedIps) ? r.data.blockedIps : []);
    } else if (t === "affiliates") {
      const r = await fetch("/api/v1/admin/affiliates").then((x) => x.json()).catch(() => null);
      setAffiliates(Array.isArray(r?.data) ? r.data : []);
    } else if (t === "currency" && isSuperAdmin) {
      const r = await fetch("/api/v1/admin/currency-prices").then((x) => x.json()).catch(() => null);
      setCurrencies(Array.isArray(r?.data?.supportedCurrencies) ? r.data.supportedCurrencies : []);
      setCurrOverrides(r?.data?.overrides ?? {});
    }
  };

  useEffect(() => {
    const t = setTimeout(() => void loadTab(tab), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const inp = "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white";

  const tabs: Array<{ id: Tab; label: string; icon: typeof ShieldAlert; superOnly?: boolean }> = [
    { id: "fraud", label: "Fraud Detection", icon: ShieldAlert },
    { id: "affiliates", label: "Affiliates", icon: Link2 },
    { id: "security", label: "IP Block & Crypto", icon: Lock, superOnly: true },
    { id: "import", label: "Bulk Import", icon: Upload, superOnly: true },
    { id: "currency", label: "Multi-Currency Prices", icon: Coins, superOnly: true },
    { id: "backup", label: "Safe DB Backup", icon: Database, superOnly: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Operations, Security &amp; Growth</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Centralized fraud scanning, IP blocking, AES-256 status, affiliate tracking, CSV/XLSX bulk import, multi-currency overrides, and safe backups.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.filter((t) => !t.superOnly || isSuperAdmin).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                tab === t.id
                  ? "bg-primary border-primary text-white shadow-md"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {notice && (
        <p className="rounded-xl border border-violet-300/40 bg-violet-500/10 px-4 py-2 text-xs font-bold text-violet-700 dark:text-violet-200">
          {notice}
        </p>
      )}

      {tab === "fraud" && (
        <section className="glass rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black">Fraud &amp; Suspicious Activity Scan ({fraud.length})</h2>
            <button type="button" onClick={() => void loadTab("fraud")} className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold">
              Re-scan Now
            </button>
          </div>
          {fraud.length === 0 ? (
            <p className="text-xs text-emerald-600 font-semibold flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Zero suspicious signals detected.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {fraud.map((s) => (
                <div key={s.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">[{s.severity.toUpperCase()} · {s.score}] {s.subjectLabel}</p>
                    <p className="text-slate-500">{s.detail} · Status: <strong>{s.status}</strong></p>
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={async () => {
                      await fetch("/api/v1/admin/fraud", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: s.id, status: "flagged" }) });
                      void loadTab("fraud");
                    }} className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white">Flag</button>
                    <button type="button" onClick={async () => {
                      await fetch("/api/v1/admin/fraud", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: s.id, status: "cleared" }) });
                      void loadTab("fraud");
                    }} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">Clear</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "security" && isSuperAdmin && (
        <section className="glass rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
              <p className="font-bold text-slate-400 uppercase text-[10px]">Your Active IP (Protected)</p>
              <p className="mt-1 font-mono text-sm font-black">{currentIp || "unknown"}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4">
              <p className="font-bold text-slate-400 uppercase text-[10px]">AES-256-GCM Vault</p>
              <p className={`mt-1 text-sm font-black ${encReady ? "text-emerald-600" : "text-amber-500"}`}>
                {encReady ? "Configured (BOZ_ENCRYPTION_KEY active)" : "Pending BOZ_ENCRYPTION_KEY (32+ chars)"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input placeholder="IP to block (e.g. 203.0.113.4)" value={newIp} onChange={(e) => setNewIp(e.target.value)} className={`${inp} font-mono`} />
            <input placeholder="Reason" value={newIpReason} onChange={(e) => setNewIpReason(e.target.value)} className={inp} />
            <button type="button" onClick={async () => {
              const res = await fetch("/api/v1/admin/ip-security", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ip: newIp, reason: newIpReason }),
              });
              const j = await res.json().catch(() => null);
              setNotice(res.ok ? `Blocked ${newIp}` : j?.error?.message || "Block failed.");
              if (res.ok) { setNewIp(""); setNewIpReason(""); void loadTab("security"); }
            }} className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white">
              Block IP Address
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {blockedIps.length === 0 ? <p className="text-slate-500">No IPs currently blocked.</p> : blockedIps.map((b) => (
              <div key={b.ip} className="py-3 flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold">{b.ip}</span> — {b.reason}
                  <span className="text-slate-400 ml-2">by {b.blockedBy}</span>
                </div>
                <button type="button" onClick={async () => {
                  await fetch(`/api/v1/admin/ip-security?ip=${encodeURIComponent(b.ip)}`, { method: "DELETE" });
                  void loadTab("security");
                }} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-bold">
                  <Trash2 className="w-3 h-3" /> Unblock
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "affiliates" && (
        <section className="glass rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            <input placeholder="CODE (e.g. PARTNER10)" value={affCode} onChange={(e) => setAffCode(e.target.value)} className={`${inp} font-mono`} />
            <input placeholder="Partner Name" value={affName} onChange={(e) => setAffName(e.target.value)} className={inp} />
            <input placeholder="Email" value={affEmail} onChange={(e) => setAffEmail(e.target.value)} className={inp} />
            <input type="number" min={0} max={50} placeholder="Comm %" value={affPct} onChange={(e) => setAffPct(Number(e.target.value) || 0)} className={inp} />
            <button type="button" onClick={async () => {
              const res = await fetch("/api/v1/admin/affiliates", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: affCode, partnerName: affName, partnerEmail: affEmail, commissionPct: affPct }),
              });
              const j = await res.json().catch(() => null);
              setNotice(res.ok ? `Created affiliate ${affCode.toUpperCase()}` : j?.error?.message || "Failed.");
              if (res.ok) { setAffCode(""); setAffName(""); setAffEmail(""); void loadTab("affiliates"); }
            }} className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-white">
              Add Affiliate
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {affiliates.length === 0 ? <p className="text-slate-500">No affiliates registered yet.</p> : affiliates.map((a) => (
              <div key={a.code} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-primary">{a.code}</span> · {a.partnerName} ({a.partnerEmail})
                  <p className="text-[11px] text-slate-500">Clicks: {a.clicks} · Conversions: {a.conversions} · Commission: {a.commissionPct}% · Earned: ${a.earnedUsd.toFixed(2)}</p>
                </div>
                <button type="button" onClick={async () => {
                  await fetch(`/api/v1/admin/affiliates?code=${encodeURIComponent(a.code)}`, { method: "DELETE" });
                  void loadTab("affiliates");
                }} className="rounded-lg border border-red-300 px-2.5 py-1 text-[11px] font-bold text-red-600">Remove</button>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "import" && isSuperAdmin && (
        <section className="glass rounded-2xl p-6 space-y-4 text-xs">
          <h2 className="text-base font-black">Bulk Import Membership Coupons (CSV / XLSX)</h2>
          <p className="text-slate-500">Columns supported: <code>code</code>, <code>discountPercent</code> (1–100), <code>maxUses</code> (optional), <code>role</code> (<code>creator</code> / <code>organizer</code> / <code>both</code>).</p>
          <input type="file" accept=".csv,.xlsx" onChange={(e) => setImportFile(e.target.files?.[0] ?? null)} className={inp} />
          <div className="flex gap-2">
            {(["dry-run", "commit"] as const).map((mode) => (
              <button key={mode} type="button" disabled={!importFile} onClick={async () => {
                if (!importFile) return;
                const fd = new FormData();
                fd.append("file", importFile);
                fd.append("mode", mode);
                const res = await fetch("/api/v1/admin/bulk-import", { method: "POST", body: fd });
                const j = await res.json().catch(() => null);
                setImportResult(JSON.stringify(j, null, 2));
              }} className={`rounded-lg px-4 py-2 font-bold text-white disabled:opacity-50 ${mode === "commit" ? "bg-emerald-600" : "bg-primary"}`}>
                {mode === "dry-run" ? "Validate (Dry-Run)" : "Commit Import"}
              </button>
            ))}
          </div>
          {importResult && <pre className="rounded-xl bg-slate-950 text-slate-100 p-4 overflow-x-auto text-[11px]">{importResult}</pre>}
        </section>
      )}

      {tab === "currency" && isSuperAdmin && (
        <section className="glass rounded-2xl p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-black">Multi-Currency Fixed Price Overrides</h2>
            <button type="button" onClick={async () => {
              const res = await fetch("/api/v1/admin/currency-prices", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(currOverrides),
              });
              setNotice(res.ok ? "Multi-currency pricing table saved." : "Failed to save currency table.");
            }} className="rounded-lg bg-primary px-4 py-2 font-bold text-white">Save Table</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-400">
                  <th className="py-2 pr-2">Currency</th>
                  <th className="py-2 pr-2">Pro / mo</th>
                  <th className="py-2 pr-2">Pro / yr</th>
                  <th className="py-2 pr-2">Premium / mo</th>
                  <th className="py-2 pr-2">Premium / yr</th>
                  <th className="py-2 pr-2">Screening</th>
                  <th className="py-2">Invite 30</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {currencies.map((code) => (
                  <tr key={code}>
                    <td className="py-2 pr-2 font-mono font-bold">{code}</td>
                    {(["proMonthly", "proAnnual", "premiumMonthly", "premiumAnnual", "screeningAddon", "invitePack30"] as const).map((field) => (
                      <td key={field} className="py-1.5 pr-2">
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={currOverrides[code]?.[field] ?? ""}
                          placeholder="auto"
                          onChange={(e) => {
                            const raw = e.target.value;
                            setCurrOverrides((prev) => {
                              const nextRow = { ...(prev[code] ?? {}) };
                              if (raw === "") delete nextRow[field];
                              else nextRow[field] = Number(raw);
                              return { ...prev, [code]: nextRow };
                            });
                          }}
                          className="w-20 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "backup" && isSuperAdmin && (
        <section className="glass rounded-2xl p-6 space-y-4 text-xs">
          <h2 className="text-base font-black">Safe Database Backup &amp; Dry-Run Validator</h2>
          <p className="text-slate-500">Exports non-secret JSON snapshot (excludes password hashes, 2FA secrets, recovery tokens) with SHA-256 checksum header.</p>
          <a href="/api/v1/admin/backup" className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white">
            <Database className="w-4 h-4" /> Download Safe Backup JSON
          </a>
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <p className="font-bold">Dry-Run Restore Validator</p>
            <input type="file" accept=".json" onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const text = await f.text();
              const res = await fetch("/api/v1/admin/backup", { method: "POST", headers: { "Content-Type": "application/json" }, body: text });
              setBackupCheckResult(JSON.stringify(await res.json().catch(() => null), null, 2));
            }} className={inp} />
            {backupCheckResult && <pre className="rounded-xl bg-slate-950 text-slate-100 p-4 overflow-x-auto text-[11px]">{backupCheckResult}</pre>}
          </div>
        </section>
      )}
    </div>
  );
}
