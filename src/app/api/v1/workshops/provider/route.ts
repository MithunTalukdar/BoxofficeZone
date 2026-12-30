import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { getSessionUser } from "@/lib/workshops/server";
import { providerProfileSchema } from "@/lib/workshops/validation";
import { safeJsonParse } from "@/lib/workshops/constants";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  }
  const provider = await prisma.workshopProvider.findUnique({ where: { userId: user.id } });
  return NextResponse.json(
    {
      data: provider
        ? {
            ...provider,
            credentials: safeJsonParse(provider.credentialsJson, []),
            createdAt: provider.createdAt.toISOString(),
            updatedAt: provider.updatedAt.toISOString(),
            verifiedAt: provider.verifiedAt?.toISOString() ?? null,
          }
        : null,
    },
    { headers: NO_STORE }
  );
}

export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  }
  const parsed = providerProfileSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: parsed.error.issues[0]?.message || "Invalid provider profile." } },
      { status: 400, headers: NO_STORE }
    );
  }
  const d = parsed.data;
  const provider = await prisma.workshopProvider.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      displayName: d.displayName,
      providerType: d.providerType,
      designation: d.designation ?? null,
      bio: d.bio ?? null,
      profileImage: d.profileImage || null,
      contactEmail: d.contactEmail,
      contactPhone: d.contactPhone ?? null,
      websiteUrl: d.websiteUrl || null,
      credentialsJson: JSON.stringify(d.credentials),
      payoutMethod: d.payoutMethod,
      payoutDetails: d.payoutDetails ?? null,
      verificationStatus: "pending",
    },
    update: {
      displayName: d.displayName,
      providerType: d.providerType,
      designation: d.designation ?? null,
      bio: d.bio ?? null,
      profileImage: d.profileImage || null,
      contactEmail: d.contactEmail,
      contactPhone: d.contactPhone ?? null,
      websiteUrl: d.websiteUrl || null,
      credentialsJson: JSON.stringify(d.credentials),
      payoutMethod: d.payoutMethod,
      payoutDetails: d.payoutDetails ?? null,
    },
  });

  return NextResponse.json(
    {
      data: {
        ...provider,
        credentials: safeJsonParse(provider.credentialsJson, []),
        createdAt: provider.createdAt.toISOString(),
        updatedAt: provider.updatedAt.toISOString(),
        verifiedAt: provider.verifiedAt?.toISOString() ?? null,
      },
    },
    { headers: NO_STORE }
  );
}
