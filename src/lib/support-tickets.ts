import { z } from "zod";

export const MAX_TICKET_ATTACHMENTS = 3;
export const MAX_TICKET_ATTACHMENT_SIZE_MB = 4;

// Base64 data URLs run ~33% larger than the raw file; this bounds the actual
// upload size, not just the string length of the data URL itself.
export function isDataUrlTooLarge(dataUrl: string, maxMb: number) {
  const commaIndex = dataUrl.indexOf(",");
  const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  const approxBytes = base64.length * 0.75;
  return approxBytes > maxMb * 1024 * 1024;
}

export const attachmentSchema = z.object({
  fileName: z.string().min(1).max(200),
  fileType: z.string().max(120).optional(),
  fileSize: z.string().max(40).optional(),
  url: z.string().min(1).startsWith("data:"),
});

export const TICKET_STATUSES = ["Raised", "In Progress", "Resolved"] as const;
export const SUBMITTER_TYPES = ["creator", "organizer"] as const;
