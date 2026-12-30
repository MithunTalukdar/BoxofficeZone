import { NextResponse } from "next/server";
import { getHomeBrandLogos } from "@/lib/brand-logos-server";
import { jsonMedia } from "@/lib/media-externalize";

export async function GET() {
  const logos = await getHomeBrandLogos();
  return jsonMedia({ data: logos });
}
