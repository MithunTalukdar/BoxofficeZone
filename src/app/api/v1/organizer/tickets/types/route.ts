import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival, toDateOrNull } from "@/lib/organizer-auth";
import { getFestivalTicketFeePct, normalizePlanTier } from "@/lib/server/ticket-fee";

const customQuestionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["text", "paragraph", "yes_no", "dropdown", "checkbox"]),
  label: z.string(),
  options: z.array(z.string()).optional().default([]),
  required: z.boolean().optional().default(false),
});

const fieldStateSchema = z.enum(["disabled", "optional", "required"]);

const formConfigSchema = z.object({
  collectFrom: z.enum(["buyer", "creator", "both"]).optional().default("buyer"),
  enabledFields: z
    .object({
      phone: fieldStateSchema.optional(),
      address: fieldStateSchema.optional(),
      gender: fieldStateSchema.optional(),
      dateOfBirth: fieldStateSchema.optional(),
    })
    .optional()
    .default({}),
  customQuestions: z.array(customQuestionSchema).optional().default([]),
});

const venueSlotSchema = z.object({
  // Null/absent for an online event's session — it's picked directly from
  // the festival's Event Date & Timing list rather than a venue.
  venueId: z.string().nullable().optional().default(null),
  title: z.string().optional().default(""),
  date: z.string(),
  time: z.string().optional().default(""),
  timeTo: z.string().optional().default(""),
});

const ticketSchema = z.object({
  id: z.string().nullable().optional(),
  name: z.string().min(1),
  type: z.enum(["free", "paid", "donation"]).optional().default("paid"),
  description: z.string().optional().default(""),
  features: z.array(z.string()).optional().default([]),
  price: z.union([z.string(), z.number()]).optional().default(0),
  quantity: z.union([z.string(), z.number()]).optional().default(0),
  date: z.string().optional().default(""),
  time: z.string().optional().default(""),
  salesStart: z.string().optional().default(""),
  salesEnd: z.string().optional().default(""),
  showRemaining: z.boolean().optional().default(false),
  absorbFees: z.boolean().optional().default(true),
  venueSlots: z.array(venueSlotSchema).optional().default([]),
});

const programSchema = z.object({
  id: z.string().nullable().optional(),
  name: z.string().optional().default(""),
  fileName: z.string().optional().default(""),
  fileUrl: z.string().optional().default(""),
});

const bodySchema = z.object({
  tickets: z.array(ticketSchema),
  programs: z.array(programSchema).optional().default([]),
  formConfig: formConfigSchema.optional(),
});

// `<input type="datetime-local">` needs a zoneless `YYYY-MM-DDTHH:mm` value.
// `toDateOrNull` parsed the organizer's input as server-local time, so format
// it back with the same local components — the field round-trips exactly.
function toDatetimeLocalValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toEditShape(t: {
  id: string;
  name: string;
  type: string;
  description: string | null;
  perks: string[];
  price: unknown;
  quantity: number;
  date: string | null;
  time: string | null;
  salesStart: Date | null;
  salesEnd: Date | null;
  showRemaining: boolean;
  absorbFees: boolean;
  venueDates: { venueId: string | null; title: string | null; date: string; time: string | null; timeTo: string | null }[];
}) {
  return {
    id: t.id,
    name: t.name,
    type: t.type,
    description: t.description ?? "",
    features: t.perks ?? [],
    price: String(t.price),
    quantity: t.quantity,
    date: t.date ?? "",
    time: t.time ?? "",
    salesStart: t.salesStart ? toDatetimeLocalValue(t.salesStart) : "",
    salesEnd: t.salesEnd ? toDatetimeLocalValue(t.salesEnd) : "",
    showRemaining: t.showRemaining,
    absorbFees: t.absorbFees,
    venueSlots: t.venueDates.map((vd) => ({ venueId: vd.venueId, title: vd.title ?? "", date: vd.date, time: vd.time ?? "", timeTo: vd.timeTo ?? "" })),
  };
}

function firstFormConfig(ticketTypes: { checkoutFormConfig: unknown }[]) {
  return ticketTypes[0]?.checkoutFormConfig ?? null;
}

function toProgramShape(p: { id: string; name: string; fileName: string | null; fileUrl: string | null }) {
  return { id: p.id, name: p.name, fileName: p.fileName ?? "", fileUrl: p.fileUrl ?? "" };
}

export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("ticketing", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId);
  if (!festival) return NextResponse.json({ data: { tickets: [], programs: [], formConfig: null, tier: "free", ticketFeePct: 0, canSellPaid: false } });

  const [ticketTypes, programs, ticketFeePct] = await Promise.all([
    prisma.ticketType.findMany({
      where: { festivalId: festival.id, archived: false },
      orderBy: { sortOrder: "asc" },
      include: { venueDates: { orderBy: { sortOrder: "asc" } } },
    }),
    prisma.festivalProgram.findMany({ where: { festivalId: festival.id }, orderBy: { sortOrder: "asc" } }),
    getFestivalTicketFeePct(prisma, festival),
  ]);

  const tier = normalizePlanTier(festival.membership);
  return NextResponse.json({
    data: {
      tickets: ticketTypes.map(toEditShape),
      programs: programs.map(toProgramShape),
      formConfig: firstFormConfig(ticketTypes),
      // Paid ticket types require a Pro/Premium plan — Standard hosts sell
      // free tickets only. The UI locks the "Paid" option when canSellPaid
      // is false; the PUT handler enforces it server-side.
      tier,
      ticketFeePct,
      canSellPaid: tier !== "free",
    },
  });
}

export async function PUT(request: Request) {
  const { organizerId, error } = await requireOrganizerAccess("ticketing", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const festival = await getOrganizerFestival(organizerId);
  if (!festival) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Create a festival before configuring tickets." } },
      { status: 404 },
    );
  }

  const incoming = parsed.data.tickets;
  const incomingPrograms = parsed.data.programs.filter((p) => p.name.trim() || p.fileUrl);

  // Standard-tier hosts can only sell free tickets. Paid ticket types need
  // a Pro or Premium plan (which is also what carries a BoxOfficeZone fee).
  if (normalizePlanTier(festival.membership) === "free" && incoming.some((t) => t.type === "paid")) {
    return NextResponse.json(
      {
        error: {
          code: "PAID_TICKETS_REQUIRE_UPGRADE",
          message: "Paid tickets are a Pro and Premium feature. Upgrade your plan to sell paid tickets, or set this ticket to Free.",
        },
      },
      { status: 403 },
    );
  }

  for (const t of incoming) {
    if (Number(t.price) < 0 || Number(t.quantity) < 0) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Price and quantity must not be negative." } },
        { status: 400 },
      );
    }
    const start = toDateOrNull(t.salesStart);
    const end = toDateOrNull(t.salesEnd);
    if (start && end && start >= end) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: `"${t.name}": sales end must be after sales start.` } },
        { status: 400 },
      );
    }
  }

  const MAX_FILE_URL_LENGTH = 8 * 1024 * 1024; // ~6MB decoded, base64-inflated
  for (const p of incomingPrograms) {
    if (p.fileUrl.length > MAX_FILE_URL_LENGTH) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: `"${p.name || p.fileName}" is too large. Max file size is 6MB.` } },
        { status: 400 },
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    const existing = await tx.ticketType.findMany({ where: { festivalId: festival.id, archived: false } });
    const existingById = new Map(existing.map((e) => [e.id, e]));

    const finalIds: string[] = [];

    for (let i = 0; i < incoming.length; i++) {
      const t = incoming[i];
      const data = {
        name: t.name,
        type: t.type,
        description: t.description || null,
        perks: t.features.map((f) => f.trim()).filter(Boolean),
        price: Number(t.price) || 0,
        quantity: Number(t.quantity) || 0,
        date: t.date || null,
        time: t.time || null,
        salesStart: toDateOrNull(t.salesStart),
        salesEnd: toDateOrNull(t.salesEnd),
        showRemaining: t.showRemaining,
        absorbFees: t.absorbFees,
        sortOrder: i,
        checkoutFormConfig: parsed.data.formConfig ?? Prisma.JsonNull,
      };

      let ticketTypeId: string;
      if (t.id && existingById.has(t.id)) {
        await tx.ticketType.update({ where: { id: t.id }, data });
        ticketTypeId = t.id;
      } else {
        const created = await tx.ticketType.create({ data: { ...data, festivalId: festival.id } });
        ticketTypeId = created.id;
      }
      finalIds.push(ticketTypeId);

      await tx.ticketVenueDate.deleteMany({ where: { ticketTypeId } });
      if (t.venueSlots.length > 0) {
        await tx.ticketVenueDate.createMany({
          data: t.venueSlots.map((slot, j) => ({
            ticketTypeId,
            venueId: slot.venueId,
            title: slot.title || null,
            date: slot.date,
            time: slot.time || null,
            timeTo: slot.timeTo || null,
            sortOrder: j,
          })),
        });
      }
    }

    const finalIdSet = new Set(finalIds);
    for (const e of existing) {
      if (!finalIdSet.has(e.id)) {
        const inUse = await tx.ticketOrder.count({ where: { ticketTypeId: e.id } });
        if (inUse === 0) {
          await tx.ticketType.delete({ where: { id: e.id } });
        } else {
          // Can't hard-delete (orders reference it, onDelete: Restrict) —
          // archive it instead so it stops appearing to buyers/Box Office
          // while historical orders keep a valid ticketType reference.
          await tx.ticketType.update({ where: { id: e.id }, data: { archived: true } });
        }
      }
    }

    await tx.festivalProgram.deleteMany({ where: { festivalId: festival.id } });
    if (incomingPrograms.length > 0) {
      await tx.festivalProgram.createMany({
        data: incomingPrograms.map((p, i) => ({
          festivalId: festival.id,
          name: p.name || p.fileName || `Program ${i + 1}`,
          fileName: p.fileName || null,
          fileUrl: p.fileUrl || null,
          sortOrder: i,
        })),
      });
    }

    // Keep the public listing's `hasTickets` flag in sync with reality —
    // it's a denormalized column read directly by /api/v1/festivals and the
    // Buy & Sell page, not derived live from the ticketType relation.
    const activeTicketCount = await tx.ticketType.count({ where: { festivalId: festival.id, archived: false } });
    await tx.festival.update({ where: { id: festival.id }, data: { hasTickets: activeTicketCount > 0 } });
  });

  const [ticketTypes, programs] = await Promise.all([
    prisma.ticketType.findMany({
      where: { festivalId: festival.id, archived: false },
      orderBy: { sortOrder: "asc" },
      include: { venueDates: { orderBy: { sortOrder: "asc" } } },
    }),
    prisma.festivalProgram.findMany({ where: { festivalId: festival.id }, orderBy: { sortOrder: "asc" } }),
  ]);

  return NextResponse.json({
    data: { tickets: ticketTypes.map(toEditShape), programs: programs.map(toProgramShape), formConfig: firstFormConfig(ticketTypes) },
  });
}
