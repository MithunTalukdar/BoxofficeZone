"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Smartphone, Sun, Mail } from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { emailPreview } from "@/lib/email-preview";
import { substituteVariables } from "@/lib/email-variables";
import { EMAIL_POLICY_LINKS } from "@/lib/email-policy";

// Shared by the three Email Setup previews (Ticket, Festival, User emails) so they
// show the same banner + footer that real custom emails are sent with.

type EmailBranding = { year: number | null; name: string | null; logo: string | null; coverImage: string | null };

function useEmailBranding() {
  const [branding, setBranding] = useState<EmailBranding | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/organizer/email-branding", { signal: controller.signal, cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((json) => {
        if (!controller.signal.aborted) setBranding(json?.data ?? null);
      })
      .catch(() => { /* Show the platform mark when branding is unavailable. */ });
    return () => controller.abort();
  }, []);
  return branding;
}

export function EmailPreview({ subject, bodyHtml, reason, festivalName, recipient }: {
  subject: string;
  bodyHtml: string;
  reason: string;
  festivalName?: string;
  recipient?: { name: string; role: string };
}) {
  const branding = useEmailBranding();
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [inboxTheme, setInboxTheme] = useState<"light" | "dark">("light");

  const name = branding?.name || festivalName || "BoxOfficeZone";
  const vars: Record<string, string> = {};
  if (branding?.name || festivalName) vars["[Festival Name]"] = name;
  if (branding?.year) vars["[Festival Year]"] = String(branding.year);
  if (recipient) {
    vars["[Recipient Name]"] = recipient.name;
    vars["[Role]"] = recipient.role;
  }
  const html = emailPreview(substituteVariables(bodyHtml, vars, "html"));
  const renderedSubject = substituteVariables(subject, vars) || "No subject";
  const isLightInbox = inboxTheme === "light";

  // Explicit inline palettes prevent global dashboard `.dark` overrides from distorting the email paper preview.
  const shellBg = isLightInbox ? "#f1f5f9" : "#0b1020";
  const headerBg = isLightInbox ? "#ffffff" : "#111629";
  const headerBorder = isLightInbox ? "#e2e8f0" : "rgba(255,255,255,0.1)";
  const paperBg = isLightInbox ? "#ffffff" : "#13192e";
  const inkPrimary = isLightInbox ? "#0f172a" : "#f8fafc";
  const inkBody = isLightInbox ? "#334155" : "#e2e8f0";
  const inkMuted = isLightInbox ? "#64748b" : "#94a3b8";
  const linkInk = isLightInbox ? "#5b21b6" : "#c4b5fd";

  return (
    <section
      aria-label="Email preview"
      className="min-w-0 w-full overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/15 shadow-lg flex flex-col"
      style={{ backgroundColor: shellBg }}
    >
      {/* Realistic Mail-Client Top Chrome */}
      <div
        className="px-4 py-3 border-b space-y-2.5"
        style={{ backgroundColor: headerBg, borderColor: headerBorder }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#fb7185" }} />
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#fbbf24" }} />
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#34d399" }} />
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider truncate" style={{ color: inkMuted }}>
              <Mail className="w-3 h-3 shrink-0" />
              Live Inbox Preview
            </span>
          </div>

          {/* Device & Inbox Theme toggles */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className="inline-flex items-center rounded-lg p-0.5 border"
              style={{
                backgroundColor: isLightInbox ? "#f1f5f9" : "rgba(255,255,255,0.06)",
                borderColor: headerBorder,
              }}
            >
              <button
                type="button"
                onClick={() => setDevice("desktop")}
                aria-label="Desktop email preview"
                title="Desktop view"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer"
                style={
                  device === "desktop"
                    ? { backgroundColor: "#7c3aed", color: "#ffffff" }
                    : { color: inkMuted }
                }
              >
                <Monitor className="w-3 h-3" />
                <span className="hidden sm:inline">Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setDevice("mobile")}
                aria-label="Mobile email preview"
                title="Mobile view"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer"
                style={
                  device === "mobile"
                    ? { backgroundColor: "#7c3aed", color: "#ffffff" }
                    : { color: inkMuted }
                }
              >
                <Smartphone className="w-3 h-3" />
                <span className="hidden sm:inline">Mobile</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setInboxTheme((t) => (t === "light" ? "dark" : "light"))}
              aria-label={`Switch preview to ${isLightInbox ? "dark" : "light"} inbox`}
              title={isLightInbox ? "Switch to dark inbox preview" : "Switch to light inbox preview"}
              className="w-7 h-7 rounded-lg border flex items-center justify-center transition-all cursor-pointer"
              style={{
                backgroundColor: isLightInbox ? "#f1f5f9" : "rgba(255,255,255,0.06)",
                borderColor: headerBorder,
                color: inkPrimary,
              }}
            >
              {isLightInbox ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Sender + Subject Header */}
        <div className="flex items-start gap-2.5 pt-1">
          <div className="w-8 h-8 rounded-xl bg-violet-500/15 flex items-center justify-center shrink-0 overflow-hidden">
            {branding?.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={branding.logo} alt="" className="w-full h-full object-contain p-0.5" />
            ) : (
              <BrandMark className="w-5" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <p className="text-xs font-bold break-words" style={{ color: inkPrimary }}>{name}</p>
              <span className="text-[10px]" style={{ color: inkMuted }}>
                to {recipient ? `${recipient.name} (${recipient.role})` : "Recipient"}
              </span>
            </div>
            <p className="whitespace-pre-wrap break-words text-sm font-black mt-0.5" style={{ color: inkPrimary }}>
              {renderedSubject}
            </p>
            <p className="text-[10px] mt-0.5" style={{ color: inkMuted }}>
              Remaining fields in brackets are personalized for each recipient.
            </p>
          </div>
        </div>
      </div>

      {/* Scrollable Email Body Canvas */}
      <div tabIndex={0} aria-label="Message and footer" className="max-h-[540px] overflow-y-auto p-3 sm:p-4">
        <div
          className="mx-auto transition-all duration-300"
          style={{ maxWidth: device === "mobile" ? "340px" : "520px" }}
        >
          <div
            className={device === "mobile" ? "rounded-[24px] p-1.5 border shadow-xl" : ""}
            style={
              device === "mobile"
                ? { borderColor: isLightInbox ? "#cbd5e1" : "rgba(255,255,255,0.18)", backgroundColor: isLightInbox ? "#e2e8f0" : "#070a14" }
                : undefined
            }
          >
            {device === "mobile" && (
              <div className="mx-auto mb-1.5 h-1.5 w-14 rounded-full" style={{ backgroundColor: isLightInbox ? "#94a3b8" : "rgba(255,255,255,0.22)" }} />
            )}
            <EmailPreviewBanner festivalName={name} branding={branding} ringColor={device === "mobile" ? (isLightInbox ? "#e2e8f0" : "#070a14") : shellBg} />
            <div
              className="rounded-b-2xl p-4 sm:p-5 shadow-sm"
              style={{ backgroundColor: paperBg, color: inkBody }}
            >
              {html ? (
                <div
                  className="prose prose-sm max-w-none [overflow-wrap:anywhere] [&_p]:my-2"
                  style={{ color: inkBody }}
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              ) : (
                <p className="text-sm" style={{ color: inkMuted }}>Write a message to preview it here.</p>
              )}
            </div>
            <EmailPreviewFooter reason={reason} inkMuted={inkMuted} linkInk={linkInk} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Festival cover banner with the logo overlapping its bottom edge. */
function EmailPreviewBanner({
  festivalName,
  branding,
  ringColor,
}: {
  festivalName: string;
  branding: EmailBranding | null;
  ringColor: string;
}) {
  const cover = branding?.coverImage;
  const logo = branding?.logo;
  return (
    <>
      <div
        className="relative w-full rounded-t-2xl overflow-hidden h-32 flex flex-col items-center justify-center"
        style={{ background: "linear-gradient(135deg, #4c1d95 0%, #6d28d9 45%, #0f0a2b 100%)" }}
      >
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <>
            <div
              className="absolute inset-0 opacity-15"
              style={{
                backgroundImage: "repeating-linear-gradient(-45deg,rgba(255,255,255,.2) 0,rgba(255,255,255,.2) 1px,transparent 0,transparent 50%)",
                backgroundSize: "12px 12px",
              }}
            />
            <p className="text-xs break-words text-center px-3 font-black uppercase tracking-widest mb-1.5" style={{ color: "#ffffff" }}>
              {festivalName}
            </p>
            <BrandMark className="w-8" />
          </>
        )}
      </div>
      <div className="flex justify-center -mt-7 mb-0 relative z-10">
        <div
          className="w-14 h-14 rounded-full shadow-lg flex items-center justify-center overflow-hidden"
          style={{
            border: `4px solid ${ringColor}`,
            backgroundColor: "#ffffff",
          }}
        >
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" className="w-full h-full object-contain" />
          ) : (
            <BrandMark className="w-8" />
          )}
        </div>
      </div>
    </>
  );
}

/** Footer line + policy links (no unsubscribe — the platform has no subscriptions). */
function EmailPreviewFooter({ reason, inkMuted, linkInk }: { reason: string; inkMuted: string; linkInk: string }) {
  return (
    <div className="mt-3 text-center space-y-1.5 pb-2 px-2">
      <p className="text-[11px] leading-relaxed" style={{ color: inkMuted }}>{reason}</p>
      <p className="text-[11px] leading-relaxed" style={{ color: linkInk }}>
        {EMAIL_POLICY_LINKS.map((l, i) => (
          <span key={l.tab}>
            {i > 0 && <span style={{ color: inkMuted }}> · </span>}
            <a href={`/terms?tab=${l.tab}`} target="_blank" rel="noreferrer" className="underline">
              {l.label}
            </a>
          </span>
        ))}
      </p>
      <p className="text-[11px] font-bold" style={{ color: inkMuted }}>
        BoxOfficeZone · Festival Management Platform
      </p>
    </div>
  );
}
