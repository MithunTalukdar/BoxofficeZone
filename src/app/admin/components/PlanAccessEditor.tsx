"use client";

import { useEffect, useState } from "react";
import { eligible, features, plans, planTools, type Feature, type Rule, type Workspace } from "@/lib/plan-access";

const labels: Record<Feature, string> = {
  "design-services": "Design requests", "api-webhooks": "Webhooks", integration: "Tracking integrations",
};
const endpoint = "/api/v1/admin/plan-access";

export default function PlanAccessEditor({ role }: { role: Workspace }) {
  const [rows, setRows] = useState<Rule[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    fetch(endpoint, { cache: "no-store", signal: request.signal })
      .then(async r => {
        if (!r.ok) throw new Error();
        const json = await r.json();
        if (!request.signal.aborted) setRows(json.data);
      })
      .catch(() => { if (!request.signal.aborted) setMessage("Could not load access settings."); });
    return () => request.abort();
  }, [reload]);

  async function change(rule: Rule) {
    setBusy(true);
    setMessage("");
    try {
      const result = await fetch(endpoint, {
        method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(rule),
      });
      if (!result.ok) throw new Error();
      const saved: Rule = (await result.json()).data;
      setRows(previous => [...(previous ?? []).filter(r =>
        r.role !== saved.role || r.plan !== saved.plan || r.feature !== saved.feature), saved]);
      setMessage(labels[saved.feature] + (saved.enabled ? " enabled." : " disabled."));
    } catch {
      setRows(null);
      setMessage("Could not confirm this change. Reload to check access.");
    } finally { setBusy(false); }
  }

  return (
    <section aria-label="Plan access" className="glass space-y-4 rounded-2xl p-4 sm:p-6 text-slate-900 dark:text-slate-50">
      <div>
        <h2 className="font-bold">Dashboard access</h2>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">Changes take effect immediately for this role. Comparison text is edited separately. Webhooks and tracking require Premium.</p>
      </div>
      {rows && <div className="grid gap-3 lg:grid-cols-3">
        {plans.map(plan => <fieldset key={plan} disabled={busy} className="min-w-0 rounded-xl border border-slate-300 px-3 pb-2 dark:border-slate-600">
          <legend className="px-1 font-bold capitalize">{plan === "free" ? "Standard" : plan}</legend>
          {features.filter(feature => eligible(plan, feature)).map(feature =>
            <label key={feature} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" className="size-5 shrink-0 accent-violet-600" checked={planTools(role, plan, rows).includes(feature)}
                onChange={event => change({ role, plan, feature, enabled: event.target.checked })} />
              {labels[feature]}
            </label>
          )}
        </fieldset>)}
      </div>}
      <p role="status" className="text-sm">{busy ? "Saving…" : message || (!rows ? "Loading…" : "")}</p>
      {!rows && message && <button className="btn-red rounded-lg px-4 py-2" onClick={() => { setMessage(""); setReload(v => v + 1); }}>Reload access settings</button>}
    </section>
  );
}
