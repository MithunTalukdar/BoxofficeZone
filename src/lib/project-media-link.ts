import { isBunnyUrl } from "./bunny-shared";

const privateProjectImage = /^\/api\/v1\/project-images\/((?:storage|local)-[a-f0-9-]{36})\.webp(?:\?until=\d{10}&sig=[0-9a-f]{64})?$/;
export function projectImageId(link?: string | null) {
  return link ? privateProjectImage.exec(link)?.[1] : undefined;
}

export type ProjectMediaLink = {
  provider: string;
  kind: "frame" | "external" | "video" | "image" | "audio" | "document";
  href: string;
  src: string;
};

// Extract identifiers only from the provider's own URL. Never pass pasted
// HTML to the DOM or forward an unknown file to a third-party preview service.
export function projectMediaLink(input: string | null | undefined): ProjectMediaLink | null {
  const value = input?.trim();
  if (value && projectImageId(value)) return { kind: "image", provider: "BoxOfficeZone", href: value, src: value };
  if (!value || !/^https?:\/\//i.test(value) || /[\u0000-\u001f<>\\]/.test(value)) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  const { href, pathname, searchParams } = url;
  const host = url.hostname.replace(/^www\./, "");
  const path = pathname.replace(/\/$/, "");
  const frame = (provider: string, src: string): ProjectMediaLink => ({ kind: "frame", provider, href, src });
  const external = (provider: string): ProjectMediaLink => ({ kind: "external", provider, href, src: "" });
  if (isBunnyUrl(value)) return frame("BoxOfficeZone", value);
  if (url.port) return external("External site");

  if (["youtube.com", "m.youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host)) {
    const id = host === "youtu.be" ? path.slice(1) : path === "/watch" ? searchParams.get("v")
      : path.match(/^\/(?:embed|shorts|v|live)\/([\w-]+)$/)?.[1];
    if (id && /^[\w-]{11}$/.test(id)) {
      const player = new URL("https://www.youtube.com/embed/" + id);
      const start = searchParams.get("start") ?? searchParams.get("t");
      if (start && /^\d+s?$/.test(start)) player.searchParams.set("start", start.replace(/s$/, ""));
      return frame("YouTube", player.href);
    }
    return external("YouTube");
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const match = path.match(/^\/(?:video\/)?(\d+)(?:\/([\w-]+))?$/);
    if (!match) return external("Vimeo");
    const player = new URL("https://player.vimeo.com/video/" + match[1]);
    const privacy = searchParams.get("h") || match[2];
    if (privacy) player.searchParams.set("h", privacy);
    player.hash = url.hash;
    return frame("Vimeo", player.href);
  }

  if (host === "fast.wistia.net" || host === "wistia.com" || host.endsWith(".wistia.com") || host === "wi.st" || host.endsWith(".wi.st")) {
    const id = path.match(/^\/(?:medias|embed\/iframe)\/([a-z\d]+)$/i)?.[1];
    return id ? frame("Wistia", "https://fast.wistia.net/embed/iframe/" + id) : external("Wistia");
  }

  if (host === "soundcloud.com" || host === "m.soundcloud.com") {
    if (path.split("/").length < 3) return external("SoundCloud");
    const player = new URL("https://w.soundcloud.com/player/");
    player.searchParams.set("url", href);
    return frame("SoundCloud", player.href);
  }
  if (host === "audiomack.com") {
    const song = path.match(/^\/([\w-]+)\/(song|album)\/([\w-]+)$/);
    if (song) return frame("Audiomack", "https://audiomack.com/embed/" + song[2] + "/" + song[1] + "/" + song[3]);
    if (/^\/embed\/(song|album)\/[\w-]+\/[\w-]+$/.test(path)) return frame("Audiomack", "https://audiomack.com" + pathname);
    return external("Audiomack");
  }
  if (host === "bandcamp.com" || host.endsWith(".bandcamp.com")) {
    if (host === "bandcamp.com" && /^\/EmbeddedPlayer\/(album|track)=\d+(?:\/|$)/.test(path) && url.protocol === "https:")
      return frame("Bandcamp", href);
    return external("Bandcamp");
  }

  if (host === "drive.google.com") {
    const id = path.match(/^\/file\/d\/([\w-]+)(?:\/(?:view|preview|edit))?$/)?.[1]
      ?? (path === "/open" ? searchParams.get("id") : null);
    if (!id || !/^[\w-]+$/.test(id)) return external("Google Drive");
    const preview = new URL("https://drive.google.com/file/d/" + id + "/preview");
    const resource = searchParams.get("resourcekey");
    if (resource) preview.searchParams.set("resourcekey", resource);
    return frame("Google Drive", preview.href);
  }
  if (host === "onedrive.live.com" || host === "1drv.ms") {
    if (host === "onedrive.live.com" && path === "/embed" && url.protocol === "https:") return frame("OneDrive", href);
    return external("OneDrive");
  }
  if (host === "dropbox.com" || host === "dl.dropboxusercontent.com") return external("Dropbox");
  const kind = /\.(?:mp4|webm|ogg|ogv|mov|m4v)$/i.test(path) ? "video"
    : /\.(?:mp3|wav|aac|flac|m4a|oga)$/i.test(path) ? "audio"
    : /\.(?:png|jpe?g|webp|gif|avif|bmp|tiff?|heic|heif)$/i.test(path) ? "image"
    : /\.(?:pdf|docx?|fdx|fountain|txt|rtf)$/i.test(path) ? "document" : null;
  return kind ? { kind, href, provider: kind === "document" ? "Document" : "Direct file", src: kind === "document" ? "" : href } : external("External site");
}
