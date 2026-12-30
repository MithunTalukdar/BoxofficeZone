import { NextResponse } from "next/server";
import { getBuyAndSellCarouselImages } from "@/lib/buy-and-sell-carousel-server";

export async function GET() {
  const images = await getBuyAndSellCarouselImages();
  return NextResponse.json({ data: images });
}
