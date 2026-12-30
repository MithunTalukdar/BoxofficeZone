// One-off seed for sample blog categories + posts. Run with:
//   npx tsx scripts/seed-blog.ts
// Safe to re-run — upserts by slug, only touches blog_category/blog_post.
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const categories = [
    { name: "Platform Updates", slug: "platform-updates", order: 0 },
    { name: "Filmmaker Stories", slug: "filmmaker-stories", order: 1 },
    { name: "Festival Guides", slug: "festival-guides", order: 2 },
  ];
  const catRows: Record<string, { id: string }> = {};
  for (const c of categories) {
    catRows[c.slug] = await prisma.blogCategory.upsert({
      where: { slug: c.slug },
      update: { name: c.name, order: c.order },
      create: c,
    });
  }
  console.log(`Seeded ${categories.length} blog categories.`);

  const posts = [
    {
      slug: "welcome-to-the-new-boxofficezone-blog",
      title: "Welcome to the New BoxOfficeZone Blog",
      excerpt: "We're launching a home for platform updates, filmmaker stories, and festival guides — all in one place.",
      coverImage: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80",
      categorySlug: "platform-updates",
      tags: ["announcement"],
      authorName: "BoxOfficeZone Team",
      content: [
        { type: "paragraph", text: "Today we're launching the BoxOfficeZone blog — a dedicated space for platform updates, behind-the-scenes filmmaker stories, and practical guides for running or entering a festival." },
        { type: "heading", text: "What to expect" },
        { type: "paragraph", text: "Expect regular posts covering new features as we ship them, interviews with creators who've found success through the platform, and deep-dive guides on everything from submission strategy to running online screenings." },
        { type: "image", url: "https://images.unsplash.com/photo-1478720143022-9099477b867a?auto=format&fit=crop&w=1200&q=80", caption: "Behind the scenes at a BoxOfficeZone-powered festival." },
        { type: "paragraph", text: "Thanks for being part of the community — more soon." },
      ],
      status: "published",
      isOnHome: true,
      order: 0,
    },
    {
      slug: "five-tips-for-your-next-festival-submission",
      title: "Five Tips for Your Next Festival Submission",
      excerpt: "Small details that make a real difference when a jury is reviewing hundreds of entries.",
      coverImage: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80",
      categorySlug: "festival-guides",
      tags: ["submissions", "tips"],
      authorName: "BoxOfficeZone Team",
      content: [
        { type: "paragraph", text: "With thousands of submissions landing in front of juries every season, small details separate the entries that get a second look from the ones that don't. Here are five that consistently matter." },
        { type: "heading", text: "1. Nail the logline" },
        { type: "paragraph", text: "A jury reads your logline before they watch a single frame. Make it specific, not vague — what actually happens, to whom, and why it matters." },
        { type: "heading", text: "2. Submit the right cut" },
        { type: "paragraph", text: "Festival cuts and general-audience cuts aren't always the same thing. Make sure the version you submit is the one you want judged." },
        { type: "gallery", images: [
          "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=600&q=80",
          "https://images.unsplash.com/photo-1478720143022-9099477b867a?auto=format&fit=crop&w=600&q=80",
          "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=600&q=80",
        ] },
        { type: "paragraph", text: "The rest comes down to timing your deadlines and being deliberate about which categories you actually fit." },
      ],
      status: "published",
      isOnHome: true,
      order: 1,
    },
    {
      slug: "from-first-short-to-sundance-a-creator-story",
      title: "From First Short to Sundance: A Creator Story",
      excerpt: "How one filmmaker used BoxOfficeZone to go from a self-funded short to a Sundance premiere.",
      coverImage: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=1200&q=80",
      categorySlug: "filmmaker-stories",
      tags: ["interview"],
      authorName: "BoxOfficeZone Team",
      content: [
        { type: "paragraph", text: "We sat down with a first-time director whose debut short traveled from a handful of local screenings to an official Sundance selection — entirely through festivals discovered and submitted to on BoxOfficeZone." },
        { type: "heading", text: "Starting small" },
        { type: "paragraph", text: "\"I didn't have a strategy at first,\" they told us. \"I just started submitting to festivals that fit the film's tone and budget, and let the momentum build from there.\"" },
      ],
      status: "published",
      isOnHome: true,
      order: 2,
    },
  ];

  for (const p of posts) {
    const { categorySlug, ...data } = p;
    await prisma.blogPost.upsert({
      where: { slug: p.slug },
      update: { ...data, categoryId: catRows[categorySlug].id, publishedAt: new Date() },
      create: { ...data, categoryId: catRows[categorySlug].id, publishedAt: new Date() },
    });
    console.log(`Seeded blog post: ${p.slug}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
