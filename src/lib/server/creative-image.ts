import sharp from "sharp";
import { MAX_CREATIVE_BYTES } from "@/lib/marketing-assets";

// Count decoded bytes and verify the actual image format before storage.
export async function creativeImage(url: string) {
  if (url.length > 4 * Math.ceil(MAX_CREATIVE_BYTES / 3) + 32) return null;
  const match = /^data:image\/(jpeg|png|webp|gif|avif);base64,([a-zA-Z0-9+/]+={0,2})$/.exec(url);
  if (!match) return null;
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.length > MAX_CREATIVE_BYTES || bytes.toString("base64") !== match[2]) return null;
  try {
    const decoder = sharp(bytes, { failOn: "error" });
    const info = await decoder.metadata();
    if (info.format !== match[1] && !(match[1] === "avif" && info.format === "heif" && info.compression === "av1")) return null;
    await decoder.resize(1, 1).raw().toBuffer();
    return { content: new Uint8Array(bytes), mimeType: "image/" + match[1] };
  } catch {
    return null;
  }
}
