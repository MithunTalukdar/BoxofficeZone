import { NextResponse } from "next/server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const inputSchema = z.object({
  title: z.string().trim().max(200).default(""),
  synopsis: z.string().trim().max(4000).default(""),
  runtimeMinutes: z.number().finite().min(0).max(1000).optional(),
  projectType: z.string().trim().max(80).optional().default(""),
});

const RULES: Array<{ category: string; keywords: string[]; runtimeNote?: (m: number) => boolean }> = [
  { category: "Film Festival", keywords: ["film", "cinema", "short", "feature", "documentary", "director", "actor", "thriller", "drama", "comedy", "sci-fi", "animation"], runtimeNote: (m) => m > 0 },
  { category: "Screenwriting Contest", keywords: ["script", "screenplay", "pilot", "teleplay", "dialogue", "writer", "screenwriter", "unproduced", "draft"] },
  { category: "Photography Contest", keywords: ["photo", "photography", "portrait", "landscape", "lens", "street", "wildlife", "editorial", "still", "camera"] },
  { category: "Music Contest", keywords: ["music", "song", "album", "composer", "vocal", "score", "soundtrack", "beat", "melody", "band"] },
  { category: "Dance Contest", keywords: ["dance", "choreography", "ballet", "hip-hop", "contemporary", "classical", "dancer", "movement"] },
  { category: "Theatre / Drama", keywords: ["theatre", "theater", "stage", "play", "monologue", "playwright", "drama", "rehearsal", "act"] },
  { category: "Art & Craft", keywords: ["painting", "sculpture", "craft", "pottery", "canvas", "exhibition", "gallery", "illustration", "textile", "drawing"] },
  { category: "Online Festival", keywords: ["online", "virtual", "digital", "streaming", "web series", "ott", "youtube", "reel", "remote"] },
  { category: "Workshop & Master Class", keywords: ["workshop", "training", "masterclass", "bootcamp", "tutorial", "course", "mentor"] },
];

export async function POST(req: Request) {
  const parsed = inputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Provide title or synopsis text." } }, { status: 400 });
  }
  const haystack = `${parsed.data.title} ${parsed.data.projectType} ${parsed.data.synopsis}`.toLowerCase();
  const runtime = parsed.data.runtimeMinutes ?? 0;

  const suggestions = RULES.map((rule) => {
    const matched = rule.keywords.filter((k) => haystack.includes(k));
    const runtimeBonus = rule.runtimeNote?.(runtime) ? 0.5 : 0;
    const rawScore = matched.length + runtimeBonus;
    const confidence = Math.min(98, Math.round((rawScore / 4) * 100));
    return {
      category: rule.category,
      confidence,
      matchedKeywords: matched.slice(0, 6),
      reason:
        matched.length > 0
          ? `Matched ${matched.length} signal(s): ${matched.slice(0, 4).join(", ")}`
          : runtimeBonus > 0
            ? `Runtime (${runtime} min) fits screening categories`
            : "General eligibility",
    };
  })
    .filter((s) => s.confidence > 0)
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 4);

  if (suggestions.length === 0) {
    suggestions.push({
      category: "Film Festival",
      confidence: 35,
      matchedKeywords: [],
      reason: "Default fallback — add synopsis keywords for sharper recommendations.",
    });
  }

  return NextResponse.json({
    data: {
      engine: "boz-local-classifier-v1",
      suggestions,
      note: "Powered locally with zero external API charges. Optionally extendable with LLM keys.",
    },
  });
}
