import { z } from "zod";
import { VERIFICATION_MAX_LINKS } from "./verification-limits";

export { VERIFICATION_MAX_FILES, VERIFICATION_MAX_LINKS, VERIFICATION_MAX_FILE_BYTES } from "./verification-limits";

// Decoded size of a base64 data URL, without decoding it.
export function dataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(",");
  const b64 = comma === -1 ? dataUrl : dataUrl.slice(comma + 1);
  const padding = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
}

export const httpLinkSchema = z
  .string()
  .trim()
  .max(2000)
  .url()
  .refine((v) => /^https?:\/\//i.test(v), { message: "Links must start with http:// or https://" });

// Optional list of links: blanks are dropped before validation, so the form
// can send its empty "add another link" rows as-is.
export const optionalLinksSchema = z
  .array(z.string())
  .optional()
  .default([])
  .transform((links) => links.map((l) => l.trim()).filter(Boolean))
  .pipe(z.array(httpLinkSchema).max(VERIFICATION_MAX_LINKS));

export const fileUploadSchema = z.object({
  data: z.string().min(1),
  filename: z.string().optional().default(""),
});
