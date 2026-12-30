import { z } from "zod";
import { isDataUrlTooLarge } from "@/lib/support-tickets";
import { imageMaxMB } from "@/lib/image-upload";

// Screenshots follow the site-wide image limit (src/lib/image-upload.ts).
export const MAX_FEEDBACK_IMAGE_SIZE_MB = imageMaxMB();

export const FEEDBACK_SUBJECTS = [
  { value: "design", label: "Design" },
  { value: "technical", label: "Technical Issue" },
  { value: "bug", label: "Bug Report" },
  { value: "improvement", label: "Improvement Idea" },
  { value: "other", label: "Other" },
] as const;

export const feedbackBodySchema = z.object({
  subject: z.enum(["design", "technical", "bug", "improvement", "other"]),
  message: z.string().trim().min(1).max(4000),
  page: z.string().max(500).optional(),
  image: z
    .object({
      fileName: z.string().min(1).max(200),
      url: z.string().min(1).startsWith("data:"),
    })
    .optional(),
});

export { isDataUrlTooLarge };
