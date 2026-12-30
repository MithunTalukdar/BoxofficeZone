"use client";

import { useEffect, useState } from "react";
import { Download, FileCheck2, RefreshCw, Save, XCircle, AlertCircle } from "lucide-react";
import { DEFAULT_GST_SETTINGS, type GstInvoiceRequestRecord, type GstSettings } from "@/lib/gst";
import { downloadGstTaxInvoicePdf } from "@/lib/gst-invoice-pdf";
import { SkeletonList } from "./Skeleton";

export default function AdminGstPanel() {
  const [settings, setSettings] = useState<GstSettings>(DEFAULT_GST_SETTINGS);
  const [requests, setRequests] = useState<GstInvoiceRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      setLoading(true);
      setLoadError("");
      fetch("/api/v1/admin/gst")
        .then((r) => r.json().then((json) => ({ ok: r.ok, json })))
        .then(({ ok, json }) => {
          if (!active) return;
          if (!ok || !json?.data) {
            setLoadError(json?.error?.message || "Could not load GST settings.");
            return;
          }
          setSettings(json.data.settings ?? DEFAULT_GST_SETTINGS);
          setRequests(Array.isArray(json.data.requests) ? json.data.requests : []);
        })
        .catch(() => {
          if (active) setLoadError("Could not load GST settings.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [reloadTick]);

  const saveSettings = async () => {
    setSaving(true);
    setNotice("");
    try {
      const res = await fetch("/api/v1/admin/gst", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Failed to save GST settings.");
      setSettings(json.data);
      setNotice("GST / VAT configuration saved.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  const reviewRequest = async (id: string, status: "issued" | "rejected") => {
    setNotice("");
    const res = await fetch("/api/v1/admin/gst", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, adminNote: status === "issued" ? "Approved and issued." : "Incomplete tax details." }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      setNotice(json?.error?.message || "Could not update request.");
      return;
    }
    setRequests((prev) => prev.map((r) => (r.id === id ? json.data : r)));
    setNotice(`Invoice request marked as ${status}.`);
  };

  if (loading) return <SkeletonList rows={4} />;
  if (loadError) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/20 p-4 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
          <AlertCircle className="w-4 h-4" /> {loadError}
        </span>
        <button type="button" onClick={() => setReloadTick((n) => n + 1)} className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-bold">
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  const inp = "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">GST / VAT &amp; Tax Invoices</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          First checkout receipts remain non-GST. Configure tax rules and issue formal GST/VAT invoices when requested.
        </p>
      </div>

      {notice && (
        <p className="rounded-xl border border-violet-300/40 bg-violet-500/10 px-4 py-2.5 text-xs font-bold text-violet-700 dark:text-violet-200">
          {notice}
        </p>
      )}

      <section className="glass rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-black text-slate-900 dark:text-white">Tax Configuration</h2>
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => setSettings((s) => ({ ...s, enabled: e.target.checked }))}
              className="h-4 w-4 accent-primary"
            />
            Enable GST/VAT Breakdown
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="space-y-1 text-xs font-bold">
            Company Legal Name
            <input value={settings.companyLegalName} onChange={(e) => setSettings((s) => ({ ...s, companyLegalName: e.target.value }))} className={inp} />
          </label>
          <label className="space-y-1 text-xs font-bold">
            GSTIN / Tax ID
            <input value={settings.gstin} onChange={(e) => setSettings((s) => ({ ...s, gstin: e.target.value }))} placeholder="19ABCDE1234F1Z5" className={`${inp} font-mono`} />
          </label>
          <label className="space-y-1 text-xs font-bold">
            SAC / HSN Code
            <input value={settings.defaultSacHsn} onChange={(e) => setSettings((s) => ({ ...s, defaultSacHsn: e.target.value }))} className={`${inp} font-mono`} />
          </label>
          <label className="space-y-1 text-xs font-bold">
            Home State (Intra-State CGST/SGST)
            <input value={settings.companyState} onChange={(e) => setSettings((s) => ({ ...s, companyState: e.target.value }))} className={inp} />
          </label>
          <label className="space-y-1 text-xs font-bold">
            Home Country
            <input value={settings.companyCountry} onChange={(e) => setSettings((s) => ({ ...s, companyCountry: e.target.value }))} className={inp} />
          </label>
          <label className="space-y-1 text-xs font-bold">
            Tax Label
            <input value={settings.taxLabel} onChange={(e) => setSettings((s) => ({ ...s, taxLabel: e.target.value }))} className={inp} />
          </label>
          <label className="space-y-1 text-xs font-bold">
            Domestic Tax % (e.g. 18)
            <input type="number" min={0} max={50} step={0.5} value={settings.defaultTaxPct} onChange={(e) => setSettings((s) => ({ ...s, defaultTaxPct: Number(e.target.value) || 0 }))} className={inp} />
          </label>
          <label className="space-y-1 text-xs font-bold">
            International Tax %
            <input type="number" min={0} max={50} step={0.5} value={settings.internationalTaxPct} onChange={(e) => setSettings((s) => ({ ...s, internationalTaxPct: Number(e.target.value) || 0 }))} className={inp} />
          </label>
          <label className="space-y-1 text-xs font-bold sm:col-span-2 lg:col-span-1">
            Registered Address
            <input value={settings.companyAddress} onChange={(e) => setSettings((s) => ({ ...s, companyAddress: e.target.value }))} className={inp} />
          </label>
        </div>

        <button type="button" onClick={() => void saveSettings()} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white disabled:opacity-60">
          <Save className="w-4 h-4" /> {saving ? "Saving…" : "Save GST Settings"}
        </button>
      </section>

      <section className="glass rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-black text-slate-900 dark:text-white">GST Invoice Requests ({requests.length})</h2>
        {requests.length === 0 ? (
          <p className="text-xs text-slate-500">No GST invoice requests yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-700 text-slate-400 uppercase">
                <tr>
                  <th className="py-2 pr-3">Invoice</th>
                  <th className="py-2 pr-3">Buyer / Tax ID</th>
                  <th className="py-2 pr-3">Order Ref</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 pr-3 font-mono font-bold">{r.invoiceNumber}</td>
                    <td className="py-3 pr-3">
                      <p className="font-bold">{r.buyerLegalName}</p>
                      <p className="text-[11px] text-slate-500">{r.buyerTaxId || "No Tax ID"} · {r.billingCountry}</p>
                    </td>
                    <td className="py-3 pr-3 font-mono">{r.transactionRef}</td>
                    <td className="py-3 pr-3 font-bold tabular-nums">{r.currency} {r.breakdown.grandTotal.toFixed(2)}</td>
                    <td className="py-3 pr-3 uppercase font-bold text-[10px]">{r.status}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {r.status === "requested" && (
                          <>
                            <button type="button" onClick={() => void reviewRequest(r.id, "issued")} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                              <FileCheck2 className="w-3.5 h-3.5" /> Issue
                            </button>
                            <button type="button" onClick={() => void reviewRequest(r.id, "rejected")} className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white">
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        )}
                        <button type="button" onClick={() => void downloadGstTaxInvoicePdf(r)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-bold">
                          <Download className="w-3.5 h-3.5" /> PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
