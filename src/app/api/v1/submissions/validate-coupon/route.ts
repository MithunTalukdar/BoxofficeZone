import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { isDiscountCodeUsable } from "@/lib/discount-code";

const bodySchema = z.object({
  festivalId: z.string().min(1),
  code: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const { festivalId, code } = parsed.data;

  const discountCode = await prisma.discountCode.findUnique({
    where: { festivalId_code: { festivalId, code: code.toUpperCase() } },
  });

  if (!discountCode || !isDiscountCodeUsable(discountCode, "submissions")) {
    return NextResponse.json({ error: { code: "INVALID_CODE", message: "Invalid or expired coupon code." } }, { status: 404 });
  }

  return NextResponse.json({
    data: { code: discountCode.code, type: discountCode.type, value: Number(discountCode.value) },
  });
}
