import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, AlertCircle, PlayCircle } from "lucide-react";
import { providers, resolveStream, streamProblem, type Stream, type Provider } from "@/lib/festival-setup";

export function StreamFields({ link, index, update, input }: {
  link: Stream; index: number; update: (patch: Partial<Stream>) => void; input: string;
}) {
  const [test, setTest] = useState(false);
  const { embed, id, error } = resolveStream(link);
  const meeting = link.provider === "Google Meet" || link.provider === "Zoom";
  const issue = streamProblem(link);
  const provider = link.provider ?? "External link";

  return (
    <div className="space-y-3 text-xs">
      <div className="mf-grid">
        <label>Provider
          <select
            className={input}
            value={provider}
            onChange={(e) => {
              const nextProvider = e.target.value as Provider;
              setTest(false);
              update({
                provider: nextProvider,
                kind: nextProvider === "Zoom" || nextProvider === "Google Meet" ? "live" : link.kind,
              });
            }}
          >
            {providers.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
        <label>Screening
          <select
            className={input}
            value={link.kind ?? "live"}
            disabled={meeting}
            onChange={(e) => update({ kind: e.target.value as Stream["kind"] })}
          >
            <option value="live">Live</option>
            <option value="recorded">Prerecorded</option>
          </select>
        </label>
      </div>

      <label className="block">{meeting ? "Meeting URL" : "Streaming URL"} *
        <input
          type="url"
          id={"mf-link-" + index}
          autoComplete="off"
          aria-invalid={!!link.url && !!error}
          value={link.url}
          onChange={(e) => { setTest(false); update({ url: e.target.value }); }}
          placeholder={
            provider === "YouTube" ? "https://www.youtube.com/watch?v=..."
              : provider === "Vimeo" ? "https://vimeo.com/123456789/privacyhash"
                : provider === "Zoom" ? "https://zoom.us/j/1234567890"
                  : provider === "Google Meet" ? "https://meet.google.com/abc-defg-hij"
                    : "https://…"
          }
          className={input}
        />
      </label>

      {/* Live validation & embed compatibility badge */}
      {link.url && !error && (
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>
            {embed
              ? `Valid ${provider} URL · Embed preview ready${id ? ` (ID: ${id})` : ""}`
              : meeting
                ? `Valid ${provider} meeting link · Opens externally (embedding unsupported)`
                : "Valid HTTPS streaming link · Opens externally"}
          </span>
        </div>
      )}
      {link.url && error && (
        <div role="alert" className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/10 px-3 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {provider === "YouTube" && (
        <p className="mf-hint">
          Use a public or unlisted video with embedding enabled. Anyone with the link may be able to watch.{" "}
          <Link href="/help/project-media" target="_blank" rel="noopener noreferrer" className="font-bold text-accent underline hover:no-underline">
            YouTube embed guide ↗
          </Link>
        </p>
      )}
      {provider === "Vimeo" && (
        <p className="mf-hint">
          Keep the complete sharing URL including its privacy hash (<code>?h=</code> or path hash). Allow embedding on this domain and share passwords separately through a secure channel.{" "}
          <Link href="/help/project-media" target="_blank" rel="noopener noreferrer" className="font-bold text-accent underline hover:no-underline">
            Vimeo embed guide ↗
          </Link>
        </p>
      )}
      {meeting && (
        <p className="mf-hint">
          {provider} does not support inline iframe embedding — confirmed viewers receive this secure external invitation link directly.
        </p>
      )}

      {!error && link.url && (
        <div className="flex flex-wrap items-center gap-2">
          {embed ? (
            <button type="button" className="mf-secondary" onClick={() => setTest(!test)}>
              <PlayCircle className="h-3.5 w-3.5" />
              {test ? "Close preview" : "Test video preview"}
            </button>
          ) : (
            <a className="mf-secondary" target="_blank" rel="noopener noreferrer" href={link.url}>
              <ExternalLink className="h-3.5 w-3.5" />
              Open link to test
            </a>
          )}
        </div>
      )}

      {!error && embed && test && (
        <div className="space-y-1.5">
          <iframe
            title="Streaming preview"
            className="aspect-video w-full rounded-xl border border-slate-200 dark:border-slate-700"
            src={embed}
            allow="fullscreen; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
          />
          <p className="mf-hint">
            Play the video to confirm access. Check domain, region, and privacy restrictions if playback fails. Embedding grants no download rights.
          </p>
        </div>
      )}

      <div className="mf-grid">
        {(["starts", "expires"] as const).map((key) => (
          <label key={key}>{key === "starts" ? "Access starts" : "Access expires"} (UTC) *
            <input
              className={input}
              type="datetime-local"
              value={link[key]?.slice(0, 16) ?? ""}
              onChange={(e) => update({ [key]: e.target.value ? e.target.value + ":00.000Z" : undefined })}
            />
          </label>
        ))}
      </div>

      <label className="block">Viewer instructions
        <textarea
          className={input}
          maxLength={500}
          rows={2}
          value={link.instructions ?? ""}
          placeholder="How to join. Leave out passwords and API keys."
          onChange={(e) => update({ instructions: e.target.value })}
        />
      </label>

      {link.url && !error && issue && <p className="mf-error" role="alert">{issue}</p>}
    </div>
  );
}
