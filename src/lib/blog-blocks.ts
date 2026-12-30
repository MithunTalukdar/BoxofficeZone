// Pure, client-safe blog content-block types/helpers — no server imports
// (no Prisma/DB). Kept separate from blog-server.ts so client components
// like BlogPostCard.tsx can use them without pulling the Prisma/pg
// dependency chain into the browser bundle.

export type BlogBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "image"; url: string; caption?: string }
  | { type: "gallery"; images: string[]; caption?: string };

/** Reading time estimate, ~200 words/min, based on paragraph/heading block text. */
export function estimateReadMinutes(content: BlogBlock[]): number {
  const words = content
    .filter((b): b is Extract<BlogBlock, { type: "paragraph" | "heading" }> => b.type === "paragraph" || b.type === "heading")
    .reduce((sum, b) => sum + b.text.trim().split(/\s+/).filter(Boolean).length, 0);
  return Math.max(1, Math.round(words / 200));
}
