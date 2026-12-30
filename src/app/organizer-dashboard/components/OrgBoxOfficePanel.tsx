"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { type Attendee, formatEventSchedule } from "./attendees/types";
import AddAttendeeModal, { type AddAttendeeValues, type TicketTypeOption } from "./attendees/AddAttendeeModal";
import ConfirmModal from "./attendees/ConfirmModal";
import PaymentMethodBadge from "./attendees/PaymentMethodBadge";
import { printInvoice, downloadInvoice, type InvoiceParams } from "./attendees/invoice";
import { formatDate, formatTime, type TicketDateGroup, type VenueOption } from "@/lib/ticket-mapper";
import type { TicketFormConfig } from "@/lib/ticket-form-config";

function IconPrint() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}
function IconDownload() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
  );
}

export default function OrgBoxOfficePanel() {
  const [ticketTypes, setTicketTypes] = useState<TicketTypeOption[]>([]);
  const [venues, setVenues] = useState<VenueOption[]>([]);
  const [dateGroups, setDateGroups] = useState<TicketDateGroup[]>([]);
  const [festivalName, setFestivalName] = useState("");
  const [festivalLocation, setFestivalLocation] = useState("");
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [loading, setLoading] = useState(true);

  const [canManage, setCanManage] = useState(false);
  const [problem, setProblem] = useState("");
  const [reload, setReload] = useState(0);
  const [currency, setCurrency] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Confirmed");
  const [archived, setArchived] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Attendee | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Attendee | null>(null);

  const loadTicketTypes = async () => {
    const res = await fetch("/api/v1/organizer/tickets");
    if (!res.ok) throw new Error("Ticket list unavailable.");
    const json = await res.json();
    setCurrency(json.data?.currency ?? "");
    setFestivalName(json.data?.festivalName ?? "");
    setFestivalLocation(json.data?.festivalLocation ?? "");
    setTicketTypes(
      (json.data?.tickets ?? []).map((t: { id: string; name: string; priceValue: number; available: number; formConfig: TicketFormConfig | null }) => ({
        id: t.id,
        name: t.name,
        priceValue: t.priceValue,
        available: t.available,
        formConfig: t.formConfig ?? null,
      })),
    );
    setVenues(json.data?.venues ?? []);
    setDateGroups(json.data?.dateGroups ?? []);
  };

  const loadAttendees = async () => {
    const res = await fetch("/api/v1/organizer/tickets/attendees");
    if (!res.ok) throw new Error("Attendees unavailable.");
    const json = await res.json();
    setCanManage(json.data?.canManage === true);
    setAttendees((json.data?.attendees ?? []).filter((a: Attendee) => a.source === "manual"));
  };

  useEffect(() => {
    (async () => {
      try {
        await Promise.all([loadTicketTypes(), loadAttendees()]);
      } catch {
        setProblem("Could not load Box Office. Check your access or try again.");
      } finally {
        setLoading(false);
      }
    })();
  }, [reload]);

  const invoiceParamsFor = (a: Attendee): InvoiceParams => ({
    festivalName,
    festivalLocation,
    bookingRef: a.bookingRef,
    buyerName: a.buyerName,
    buyerEmail: a.buyerEmail,
    buyerPhone: a.buyerPhone,
    ticketTypeName: a.ticketType,
    quantity: a.quantity,
    unitPrice: Number(a.unitPrice.replace(/[^0-9.]/g, "")),
    total: Number(a.total.replace(/[^0-9.]/g, "")),
    currency: a.currency,
    paymentMethod: a.paymentMethod,
    issuedAt: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
    eventInfo: [a.venueName, formatEventSchedule(a) !== "—" ? formatEventSchedule(a) : null].filter(Boolean).join(" · ") || null,
  });

  const handlePrint = (a: Attendee) => printInvoice(invoiceParamsFor(a));
  const handleDownload = (a: Attendee) => downloadInvoice(invoiceParamsFor(a));

  const handleAdd = async (values: AddAttendeeValues) => {
    const res = await fetch("/api/v1/organizer/tickets/attendees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) throw new Error(json?.error?.message ?? "add failed");
    await Promise.all([loadTicketTypes(), loadAttendees()]);

    const venueName = values.venueId ? venues.find((v) => v.id === values.venueId)?.name ?? null : null;
    const eventInfo =
      [venueName, values.date ? formatDate(values.date) : null, values.time ? formatTime(values.time) : null].filter(Boolean).join(" · ") || null;

    printInvoice({
      festivalName,
      festivalLocation,
      bookingRef: json.data.bookingRef,
      buyerName: values.buyerName,
      buyerEmail: values.buyerEmail,
      buyerPhone: values.buyerPhone || null,
      ticketTypeName: ticketTypes.find((t) => t.id === values.ticketTypeId)?.name ?? "",
      quantity: values.quantity,
      unitPrice: values.amount / values.quantity,
      total: values.amount,
      currency,
      paymentMethod: values.paymentMethod,
      issuedAt: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      eventInfo,
    });
  };

  const handleEdit = async (values: AddAttendeeValues) => {
    if (!editTarget) return;
    const res = await fetch(`/api/v1/organizer/tickets/attendees/${editTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "edit",
        buyerName: values.buyerName,
        buyerEmail: values.buyerEmail,
        buyerPhone: values.buyerPhone,
        quantity: values.quantity,
        paymentMethod: values.paymentMethod,
        amount: values.amount,
        customAnswers: values.customAnswers,
      }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      throw new Error(json?.error?.message ?? "edit failed");
    }
    await Promise.all([loadTicketTypes(), loadAttendees()]);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      const res = await fetch("/api/v1/organizer/tickets/attendees/" + target.id, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setAttendees(prev => prev.filter(a => a.id !== target.id));
      await loadTicketTypes();
    } catch {
      setProblem("Could not confirm deletion. Reload to check the entry.");
    }
  };

  const toggleArchive = async (row: Attendee) => {
    try {
      const response = await fetch("/api/v1/organizer/tickets/attendees/" + row.id, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: row.archivedAt ? "restore" : "archive" }),
      });
      if (!response.ok) throw new Error();
      await loadAttendees();
    } catch {
      setProblem("Could not confirm archive status. Reload to check the entry.");
    }
  };

  const needle = query.trim().toLowerCase();
  const filtered = attendees.filter(row => {
    if (!!row.archivedAt !== archived || (status && row.status !== status)) return false;
    const date = new Date(row.createdAt);
    if (from && date < new Date(from + "T00:00:00")) return false;
    if (to && date > new Date(to + "T23:59:59.999")) return false;
    return [row.id, row.bookingRef, row.ticketType, row.buyerName, row.buyerEmail, row.paymentMethod]
      .some(value => value.toLowerCase().includes(needle));
  });
  const exportReport = () => {
    const lines = [
      ["Booking", "Ticket type", "Status", "Active tickets", "Active total", "Currency", "Payment", "Issued (UTC)"],
      ...filtered.map(row => [row.bookingRef, row.ticketType, row.status, String(row.quantity), row.total, row.currency, row.paymentMethod, row.createdAt]),
    ];
    const quote = (value: string) => {
      const safe = /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const csv = lines.map(line => line.map(quote).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.download = "box-office.csv";
    link.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const control = "min-w-0 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-100";
  if (problem) return (
    <div className="glass rounded-xl p-5">
      <p role="alert" className="text-sm text-red-700 dark:text-red-300">{problem}</p>
      <button type="button" className="btn-ghost mt-3" onClick={() => {
        setProblem(""); setLoading(true); setAttendees([]); setCanManage(false); setReload(n => n + 1);
      }}>Reload</button>
    </div>
  );

  return (
    <div className="min-w-0 space-y-6">
      <div className="glass rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Box Office</h2>
            <p className="text-sm text-slate-400 mt-0.5">Sell tickets in person and record cash, online, or complimentary entries.</p>
          </div>
          <button
            onClick={() => setAddOpen(true)}
            disabled={!canManage || ticketTypes.length === 0}
            className="btn-red text-xs px-4 py-2.5 flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
            Add Attendee
          </button>
        </div>

        {ticketTypes.length === 0 && !loading && (
          <p className="text-xs text-amber-500 bg-amber-500/5 border border-amber-500/20 rounded-lg px-3.5 py-2.5 mb-4">
            Create a ticket type first (in Manage Tickets) before adding Box Office attendees.
          </p>
        )}

        <div className="grid gap-3 mb-4 sm:grid-cols-2 xl:grid-cols-4 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <label className="min-w-0 grid gap-1">Search entries
            <input className={control} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Attendee, ticket or ID" />
          </label>
          <label className="min-w-0 grid gap-1">Order status
            <select className={control} value={status} onChange={event => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {Array.from(new Set(["Confirmed", ...attendees.map(row => row.status)])).map(value => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label className="min-w-0 grid gap-1">Issued from<input type="date" className={control} value={from} max={to} onChange={event => setFrom(event.target.value)} /></label>
          <label className="min-w-0 grid gap-1">Issued through<input type="date" className={control} value={to} min={from} onChange={event => setTo(event.target.value)} /></label>
        </div>
        <div className="mb-5 flex flex-wrap gap-3 items-center text-xs font-semibold text-slate-700 dark:text-slate-200">
          <button className="btn-ghost px-3 py-2" type="button" onClick={() => { setFrom(""); setTo(""); }}>All time</button>
          <label className="flex items-center gap-2"><input type="checkbox" checked={archived} onChange={event => setArchived(event.target.checked)} />Archived only</label>
          <span role="status">{filtered.length} entries</span>
          <button className="btn-ghost px-3 py-2 sm:ml-auto" disabled={!filtered.length} type="button" onClick={exportReport}>Download report</button>
        </div>
        {loading && <SkeletonList rows={3} />}
        {!loading && attendees.length > 0 && filtered.length === 0 && (
          <p className="text-sm text-slate-600 dark:text-slate-300 py-6">No entries match these filters.</p>
        )}

        {!loading && attendees.length === 0 && (
          <p className="text-sm text-slate-400 text-center py-10">No Box Office entries yet. Add your first walk-in attendee above.</p>
        )}

        {!loading && filtered.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800">
                  <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Buyer</th>
                  <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Ticket</th>
                  <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Venue / Date</th>
                  <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Qty</th>
                  <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Total</th>
                  <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Payment</th>
                  <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Date</th>
                  <th className="pb-3 px-3 text-[10px] font-black text-slate-400 uppercase tracking-wider"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id} className="border-b border-slate-100/50 dark:border-slate-800/40 hover:bg-slate-50/60 dark:hover:bg-slate-800/20 transition-colors">
                    <td className="py-3 px-3">
                      <p className="font-bold text-xs text-slate-800 dark:text-white">{a.buyerName}</p>
                      <p className="text-[10px] font-mono text-slate-400">{a.bookingRef}</p>
                      <span className="text-xs text-slate-600 dark:text-slate-300">{a.status}</span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400">{a.ticketType}</td>
                    <td className="py-3 px-3 text-xs text-slate-500 dark:text-slate-400">
                      {a.venueName && <p className="font-bold text-slate-700 dark:text-slate-300">{a.venueName}</p>}
                      <p>{formatEventSchedule(a)}</p>
                    </td>
                    <td className="py-3 px-3 text-xs font-bold text-slate-700 dark:text-slate-300">{a.quantity}</td>
                    <td className="py-3 px-3 text-xs font-bold text-[#1cac78]">{a.total}</td>
                    <td className="py-3 px-3"><PaymentMethodBadge method={a.paymentMethod} /></td>
                    <td className="py-3 px-3 text-xs text-slate-500">{a.date}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5 justify-end">
                        <button
                          onClick={() => handlePrint(a)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-accent hover:bg-primary/10 transition-colors"
                          title="Print / regenerate invoice"
                        >
                          <IconPrint />
                        </button>
                        <button
                          onClick={() => handleDownload(a)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-accent hover:bg-primary/10 transition-colors"
                          title="Download invoice"
                        >
                          <IconDownload />
                        </button>
                        {canManage && <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={() => toggleArchive(a)}>
                          {a.archivedAt ? "Restore" : "Archive"}
                        </button>}
                        {canManage && a.status === "Confirmed" && <>
                        <button
                          onClick={() => setEditTarget(a)}
                          className="text-[11px] font-bold text-slate-500 hover:text-accent px-2 py-1 rounded-lg hover:bg-primary/10 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget(a)}
                          className="text-[11px] font-bold text-slate-400 hover:text-[#e22635] px-2 py-1 rounded-lg hover:bg-[#e22635]/10 transition-colors"
                        >
                          Delete
                        </button>
                        </>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {addOpen && (
        <AddAttendeeModal
          open
          onClose={() => setAddOpen(false)}
          ticketTypes={ticketTypes}
          venues={venues}
          dateGroups={dateGroups}
          onSubmit={handleAdd}
        />
      )}

      {editTarget && (
        <AddAttendeeModal
          key={editTarget.id}
          open
          onClose={() => setEditTarget(null)}
          ticketTypes={ticketTypes}
          venues={venues}
          dateGroups={dateGroups}
          attendee={editTarget}
          onSubmit={handleEdit}
        />
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Remove this entry?"
        message={deleteTarget ? `This removes ${deleteTarget.buyerName}'s Box Office entry entirely. This cannot be undone.` : ""}
        confirmLabel="Remove Entry"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
