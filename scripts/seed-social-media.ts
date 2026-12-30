import "dotenv/config";
import { prisma } from "../src/lib/auth";

/**
 * Seeds the social platform links shown in the site Footer, matching what
 * used to be hardcoded there before AdminSocialMediaPanel made them
 * admin-managed. Safe to re-run — upserts by `platform`. `color` is left
 * unset so the footer keeps its existing monochrome icon look; admins can
 * opt any link into its brand color from the admin panel afterwards.
 */

const LINKS = [
  { platform: "Instagram", icon: "simple-icons:instagram", url: "https://www.instagram.com/theboxofficezone/", color: null, order: 0 },
  { platform: "Facebook", icon: "simple-icons:facebook", url: "https://www.facebook.com/theboxofficezone", color: null, order: 1 },
  { platform: "LinkedIn", icon: "simple-icons:linkedin", url: "https://www.linkedin.com/company/boxofficezone/", color: null, order: 2 },
  { platform: "Quora", icon: "simple-icons:quora", url: "https://boxofficezone.quora.com/", color: null, order: 3 },
  { platform: "YouTube", icon: "simple-icons:youtube", url: "https://www.youtube.com/@boxofficezone", color: null, order: 4 },
  { platform: "Blogger", icon: "simple-icons:blogger", url: "https://theboxofficezone.blogspot.com/", color: null, order: 5 },
];

async function main() {
  for (const link of LINKS) {
    const existing = await prisma.socialMediaLink.findFirst({ where: { platform: link.platform }, select: { id: true } });
    if (existing) {
      await prisma.socialMediaLink.update({ where: { id: existing.id }, data: link });
    } else {
      await prisma.socialMediaLink.create({ data: { ...link, active: true } });
    }
  }
  console.log(`Seeded ${LINKS.length} social media links.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
