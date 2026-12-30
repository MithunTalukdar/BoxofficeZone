import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { saveDataUrlImage, LocalMediaError } from "@/lib/local-media";


export async function GET() {
  const { error } = await requireChannelPermission("home-management", "view");
  if (error) return error;

  const images = await prisma.buyAndSellCarouselImage.findMany({ orderBy: { order: "asc" } });
  return NextResponse.json({ data: images });
}

const bodySchema = z.object({
  // A full "data:image/...;base64,..." URI as produced by FileReader.readAsDataURL.
  dataUrl: z.string().trim().min(1),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("home-management", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }

  let link: string;
  try {
    ({ link } = await saveDataUrlImage({ dataUrl: parsed.data.dataUrl, dir: "buy-and-sell-carousel" }));
  } catch (err) {
    if (err instanceof LocalMediaError) {
      return NextResponse.json({ error: { code: "UPLOAD_FAILED", message: err.message } }, { status: 400 });
    }
    throw err;
  }

  const maxOrder = await prisma.buyAndSellCarouselImage.aggregate({ _max: { order: true } });
  const created = await prisma.buyAndSellCarouselImage.create({
    data: { image: link, order: (maxOrder._max.order ?? -1) + 1 },
  });

  return NextResponse.json({ data: created });
}
