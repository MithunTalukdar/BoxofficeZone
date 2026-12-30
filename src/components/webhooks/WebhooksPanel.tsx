"use client";

import { usePanelRequest } from "@/hooks/usePanelRequest";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@iconify/react";
import { CREATOR_EVENT_GROUPS, ORGANIZER_EVENT_GROUPS, type WebhookEventGroup } from "@/lib/webhook-events";

type Webhook = { id: string; name: string; url: string; events: string[]; active: boolean };
type Role = "creator" | "organizer";

const INTEGRATION_EXAMPLES = [
  { name: "Zapier", icon: "simple-icons:zapier", color: "#FF4A00" },
  { name: "Make", icon: "simple-icons:make", color: "#6D00CC" },
  { name: "n8n", icon: "simple-icons:n8n", color: "#EA4B71" },
  { name: "IFTTT", icon: "simple-icons:ifttt", color: undefined },
  { name: "Slack", icon: "simple-icons:slack", color: "#4A154B" },
  { name: "Notion", icon: "simple-icons:notion", color: undefined },
];

const ROLE_CONFIG: Record<Role, { description: string; eventGroups: WebhookEventGroup[] }> = {
  creator: {
    description: "Integrate BoxOfficeZone with your tools and automate workflows.",
    eventGroups: CREATOR_EVENT_GROUPS,
  },
  organizer: {
    description: "Integrate your film festival with CRM pipelines, spreadsheets, and confirmation workflows.",
    eventGroups: ORGANIZER_EVENT_GROUPS,
  },
};

function SkeletonList() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-3 animate-pulse">
          <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3 w-64 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-5 w-28 rounded-full bg-slate-200 dark:bg-slate-800" />
        </div>
      ))}
    </div>
  );
}

function EventsMultiSelect({ eventGroups, selected, onToggle }: { eventGroups: WebhookEventGroup[]; selected: string[]; onToggle: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const allEvents = eventGroups.flatMap(g => g.events);

  const toggleOpen = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) setCoords({ top: rect.bottom + 8, left: rect.left, width: rect.width });
    setOpen(o => !o);
  };

  useEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (rect) setCoords({ top: rect.bottom + 8, left: rect.left, width: rect.width });
    };
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Events to Listen To</label>
      <button
        type="button"
        ref={triggerRef}
        onClick={toggleOpen}
        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-left focus:outline-none focus:ring-2 focus:ring-primary/30"
      >
        <span className={selected.length ? "text-slate-800 dark:text-white" : "text-slate-400"}>
          {selected.length ? `${selected.length} event${selected.length !== 1 ? "s" : ""} selected` : "Select events…"}
        </span>
        <svg className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && typeof document !== "undefined" && createPortal(
        <div
          ref={menuRef}
          style={{ position: "fixed", top: coords.top, left: coords.left, width: coords.width }}
          className="z-[200] max-h-80 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-2 space-y-3"
        >
          {eventGroups.map(group => (
            <div key={group.group}>
              <p className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wide">{group.group}</p>
              {group.events.map(evt => (
                <label key={evt.id} className="flex items-start gap-2.5 px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selected.includes(evt.id)}
                    onChange={() => onToggle(evt.id)}
                    className="mt-0.5 accent-primary"
                  />
                  <span>
                    <span className="block text-xs font-bold text-slate-800 dark:text-white">{evt.label}</span>
                    <span className="block text-[10px] font-mono text-slate-400">{evt.id}</span>
                    <span className="block text-[11px] text-slate-400 mt-0.5">{evt.description}</span>
                  </span>
                </label>
              ))}
            </div>
          ))}
        </div>,
        document.body
      )}

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {selected.map(id => {
            const evt = allEvents.find(e => e.id === id);
            return (
              <span key={id} className="flex items-center gap-1 pl-2 pr-1 py-0.5 bg-primary/8 text-accent text-[10px] font-bold rounded-full">
                {evt?.label ?? id}
                <button type="button" onClick={() => onToggle(id)} className="w-3.5 h-3.5 flex items-center justify-center rounded-full hover:bg-primary/20">×</button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function WebhooksPanel({ role }: { role: Role }) {
  const { description, eventGroups } = ROLE_CONFIG[role];
  const allEvents = eventGroups.flatMap(g => g.events);
  const endpoint = `/api/v1/${role}/webhooks`;

  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [showNewWebhook, setShowNewWebhook] = useState(false);
  const [newWebhook, setNewWebhook] = useState({ name: "", url: "", events: [] as string[] });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const { loading, failed: loadFailed, reload: loadWebhooks } = usePanelRequest(endpoint, async signal => {
    const res = await fetch(endpoint, { signal });
    const json = await res.json().catch(() => ({ data: [] }));
    if (!res.ok) throw new Error("Dashboard data unavailable");
    if (signal.aborted) return;
    setWebhooks(json.data ?? []);
  });



  const toggleEvent = (event: string) => {
    setNewWebhook(prev => ({
      ...prev,
      events: prev.events.includes(event) ? prev.events.filter(e => e !== event) : [...prev.events, event],
    }));
  };

  const handleAddWebhook = async () => {
    if (!newWebhook.name || !newWebhook.url) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newWebhook),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setSaveError(json.error?.message ?? "Failed to add webhook.");
        return;
      }
      loadWebhooks();
      setNewWebhook({ name: "", url: "", events: [] });
      setShowNewWebhook(false);
    } finally {
      setSaving(false);
    }
  };

  const toggleWebhook = async (id: string) => {
    const target = webhooks.find(w => w.id === id);
    if (!target) return;
    setWebhooks(prev => prev.map(w => w.id === id ? { ...w, active: !w.active } : w));
    const res = await fetch(`${endpoint}/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !target.active }),
    }).catch(() => null);
    if (!res || !res.ok) loadWebhooks();
  };

  const deleteWebhook = async (id: string) => {
    setWebhooks(prev => prev.filter(w => w.id !== id));
    const res = await fetch(`${endpoint}/${id}`, { method: "DELETE" }).catch(() => null);
    if (!res || !res.ok) loadWebhooks();
  };

  if (loadFailed) return <div role="alert" className="glass rounded-xl p-5">Unable to load this section. <button className="font-bold underline" onClick={loadWebhooks}>Try again</button></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Webhooks</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{description}</p>
      </div>

      <div className="space-y-4">
        <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-bold text-slate-800 dark:text-white">Integrate with your favorite tools</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Add a webhook to connect BoxOfficeZone with automation platforms like these.
              </p>
            </div>
            <button onClick={() => setShowNewWebhook(true)} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all shrink-0 whitespace-nowrap">
              + Add Webhook
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mt-4">
            {INTEGRATION_EXAMPLES.map(({ name, icon, color }) => (
              <div key={name} className="flex flex-col items-center gap-1.5" title={name}>
                <Icon icon={icon} width={28} height={28} style={color ? { color } : undefined} className="text-slate-400 dark:text-slate-300" />
                <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">{name}</span>
              </div>
            ))}
            <div className="flex flex-col items-center gap-1.5 text-slate-400 dark:text-slate-500">
              <div className="w-7 h-7 flex items-center justify-center">
                <Icon icon="ph:dots-three-bold" width={24} height={24} />
              </div>
              <span className="text-[10px] font-bold">& more</span>
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-500">{webhooks.length} webhook{webhooks.length !== 1 ? "s" : ""} configured</p>

        {loading ? (
          <SkeletonList />
        ) : (
          webhooks.map(w => (
            <div key={w.id} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-bold text-slate-800 dark:text-white">{w.name}</p>
                  <p className="text-xs font-mono text-slate-400 mt-0.5 break-all">{w.url}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => toggleWebhook(w.id)}
                    className={`relative inline-flex h-5 w-9 cursor-pointer rounded-full border-2 border-transparent transition-colors ${w.active ? "bg-primary" : "bg-slate-200 dark:bg-slate-700"}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${w.active ? "translate-x-4" : "translate-x-0"}`} />
                  </button>
                  <button onClick={() => deleteWebhook(w.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {w.events.map(id => {
                  const evt = allEvents.find(e => e.id === id);
                  return (
                    <span key={id} className="px-2 py-0.5 bg-primary/8 text-accent text-[10px] font-bold rounded-full">{evt?.label ?? id}</span>
                  );
                })}
              </div>
            </div>
          ))
        )}

        {showNewWebhook && (
          <div className="bg-white dark:bg-slate-900 border border-primary/30 rounded-2xl p-6 space-y-4">
            <h2 className="font-bold text-slate-800 dark:text-white">New Webhook</h2>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Name</label>
              <input type="text" value={newWebhook.name} onChange={e => setNewWebhook(p => ({ ...p, name: e.target.value }))} placeholder="My Webhook" className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Endpoint URL</label>
              <input type="url" value={newWebhook.url} onChange={e => setNewWebhook(p => ({ ...p, url: e.target.value }))} placeholder="https://your-endpoint.com/webhook" className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
            <EventsMultiSelect eventGroups={eventGroups} selected={newWebhook.events} onToggle={toggleEvent} />
            {saveError && <p className="text-xs font-bold text-red-500">{saveError}</p>}
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setShowNewWebhook(false); setSaveError(null); }} className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">Cancel</button>
              <button onClick={handleAddWebhook} disabled={saving} className="px-4 py-2.5 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all disabled:opacity-60">
                {saving ? "Adding…" : "Add Webhook"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
