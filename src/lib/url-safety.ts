/**
 * Shared guard for any externally-supplied URL a creator pastes in (project
 * website, trailer, main video/screener, gallery/attachment links, news
 * links, …) before it's stored or used in an `href`/`iframe src`/`video
 * src`. Only `http:`/`https:` are allowed — everything else (`javascript:`,
 * `data:`, `vbscript:`, a bare `mailto:`, malformed strings, …) is rejected.
 */
export function isSafeExternalUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  return parsed.protocol === "http:" || parsed.protocol === "https:";
}

/** Same check, but returns the trimmed value on success or `null` on failure — handy for render-time guards where you want to fall back to "don't render this link". */
export function safeExternalUrlOrNull(value: string | null | undefined): string | null {
  if (!isSafeExternalUrl(value)) return null;
  return (value as string).trim();
}
