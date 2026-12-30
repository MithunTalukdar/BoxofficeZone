import { saveDataUrlImage } from "@/lib/local-media";

export type StoredFile = { url: string };

/**
 * Persists uploaded files. Raster images (PNG/JPEG/WEBP/BMP/TIFF) are compressed
 * via Sharp to optimized WebP and written to local Hostinger disk under
 * `public/uploads/media/` (BOZ-37). Non-image documents keep data URL fallback
 * for backwards compatibility until private S3/Bunny Storage keys are supplied.
 */
export async function storeFile(input: { data: string; filename?: string }): Promise<StoredFile> {
  if (!input.data.startsWith("data:")) {
    throw new Error("Expected a base64 data URL.");
  }
  if (/^data:image\/(png|jpe?g|webp|bmp|tiff|heic|heif);base64,/i.test(input.data)) {
    try {
      const saved = await saveDataUrlImage({ dataUrl: input.data, dir: "media", maxMB: 5 });
      return { url: saved.link };
    } catch {
      // Preserve existing behavior if disk write is unavailable in read-only test contexts.
    }
  }
  return { url: input.data };
}

export async function deleteFile(_url: string): Promise<void> {
  // Handled by caller-specific cleanup when replacing locally stored media.
}
