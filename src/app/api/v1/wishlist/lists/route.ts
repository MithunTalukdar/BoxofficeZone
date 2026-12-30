import { applyTicketAvailability } from "@/lib/server/card-availability";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { mapFestival } from "@/lib/festival-mapper";
import { FESTIVAL_PUBLIC_INCLUDE, LISTED_FESTIVAL_WHERE } from "@/lib/server/public-festivals";

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("submissions", "view");
  if (error) return error;

  const lists = await prisma.customList.findMany({
    where: { creatorId: creatorId! },
    include: {
      festivals: {
        where: { festival: LISTED_FESTIVAL_WHERE },
        orderBy: { sortOrder: "asc" },
        include: { festival: { include: FESTIVAL_PUBLIC_INCLUDE } },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  await applyTicketAvailability(prisma, lists.flatMap((list) => list.festivals.map((row) => row.festival)));
  const data = lists.map((l) => ({
    id: l.id,
    name: l.name,
    description: l.description ?? "",
    festivals: l.festivals.map((f) => mapFestival(f.festival)),
  }));

  return NextResponse.json({ data });
}

const bodySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export async function POST(request: Request) {
  const { creatorId, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const list = await prisma.customList.create({
    data: {
      creatorId: creatorId!,
      name: parsed.data.name,
      description: parsed.data.description || null,
    },
  });

  return NextResponse.json({ data: { id: list.id, name: list.name, description: list.description ?? "", festivals: [] } }, { status: 201 });
}
