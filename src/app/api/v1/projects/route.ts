import { hasConfiguredDatabase } from "@/lib/db-configured";
import { validateProjectUploads } from "@/lib/server/project-media";
import { projectPasswordPatch } from "@/lib/server/project-password";
import { NextResponse } from "next/server";
import { ACTIVE_ACCOUNT } from "@/lib/account-active";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { projectBodySchema, projectScalarData, projectNestedCreateData, PROJECT_FULL_INCLUDE, mapDbProjectToPublicProject, type ProjectWithRelations } from "@/lib/project-mapper";
import { projectData } from "@/lib/data";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function csv(param: string | null): string[] {
  return param ? param.split(",").map((s) => s.trim()).filter(Boolean) : [];
}

const MAX_PAGE_SIZE = 50;
const DEFAULT_PAGE_SIZE = 25;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sponsoredOnly = searchParams.get("sponsored") === "true";
  const now = new Date();

  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, parseInt(searchParams.get("pageSize") ?? "") || DEFAULT_PAGE_SIZE));

  if (!hasConfiguredDatabase()) {
    const start = (page - 1) * pageSize;
    return NextResponse.json({
      data: projectData.slice(start, start + pageSize),
      meta: { page, pageSize, total: projectData.length, totalPages: Math.max(1, Math.ceil(projectData.length / pageSize)) },
    });
  }
  const q = searchParams.get("q")?.trim() ?? "";
  const types = csv(searchParams.get("type")).filter((v) => v !== "All");
  const categories = csv(searchParams.get("category")).filter((v) => v !== "All");
  const genres = csv(searchParams.get("genre")).filter((v) => v !== "All");
  const statuses = csv(searchParams.get("status")).filter((v) => v !== "All");
  const country = searchParams.get("country")?.trim() ?? "";
  const language = searchParams.get("language")?.trim() ?? "";
  const sort = searchParams.get("sort") ?? "most-popular";

  // Every clause here is either indexable (equality/array-contains) or a
  // bounded `take` — never an unfiltered/unlimited scan of the table,
  // regardless of how many projects exist.
  const where: Prisma.ProjectWhereInput = {
    visibility: "public",
    suspended: false,
    creator: ACTIVE_ACCOUNT,
    // "Featured" quick-filter — currently active in the admin-managed
    // "sponsor" SponsorshipSlot subcategory.
    ...(sponsoredOnly
      ? {
          sponsorshipSlots: {
            some: {
              entityType: "project",
              slot: "sponsor",
              AND: [
                { OR: [{ startAt: null }, { startAt: { lte: now } }] },
                { OR: [{ endAt: null }, { endAt: { gte: now } }] },
              ],
            },
          },
        }
      : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { creator: { name: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
    ...(types.length ? { projectType: { in: types } } : {}),
    ...(categories.length ? { categories: { hasSome: categories } } : {}),
    ...(genres.length ? { genres: { hasSome: genres } } : {}),
    ...(country ? { country: { equals: country, mode: "insensitive" } } : {}),
    ...(language ? { language: { equals: language, mode: "insensitive" } } : {}),
  };

  const statusClauses: Prisma.ProjectWhereInput[] = [];
  if (statuses.includes("Verified")) statusClauses.push({ creator: { creatorProfile: { isVerified: true } } });
  if (statuses.includes("Pro")) statusClauses.push({ creator: { creatorMembership: "pro" } });
  if (statuses.includes("Premium")) statusClauses.push({ creator: { creatorMembership: "premium" } });
  if (statusClauses.length) where.AND = statusClauses;

  const orderBy: Prisma.ProjectOrderByWithRelationInput[] =
    sort === "recently-added"
      ? [{ createdAt: "desc" }]
      : [{ createdAt: "desc" }]; // "most-popular" and other sort keys default to newest-first — a true popularity/rating score isn't tracked yet.

  const [total, projects] = await Promise.all([
    prisma.project.count({ where }),
    prisma.project.findMany({
      where,
      include: { ...PROJECT_FULL_INCLUDE, creator: { include: { creatorProfile: true } } },
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return NextResponse.json({
    data: projects.map(({ creator, ...rest }) => mapDbProjectToPublicProject(rest as unknown as ProjectWithRelations, creator)),
    meta: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
  });
}

export async function POST(request: Request) {
  const { session, creatorId, creator, isTeamMember, error } = await requireCreatorAccess("projects", "manage");
  if (error) return error;
  // A team member's own account can be any role — what matters is the creator
  // workspace they're acting in.
  if (!isTeamMember && session!.user.role !== "creator") {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Switch to your creator account to upload a project." } },
      { status: 403 },
    );
  }

  const parsed = projectBodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  if (b.filePrivacy === "password") {
    const creatorMembership = creator!.creatorMembership;
    if (creatorMembership !== "pro" && creatorMembership !== "premium") {
      return NextResponse.json(
        { error: { code: "PRO_REQUIRED", message: "Project Password Protection is available on the Pro plan and above. Upgrade your plan to use it." } },
        { status: 403 },
      );
    }
  }

  if (b.visibility === "public" || b.visibility === "festival") {
    const profile = await prisma.creatorProfile.findUnique({ where: { userId: creatorId! }, select: { isVerified: true } });
    if (!profile?.isVerified) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Verify your creator account before using this visibility." } },
        { status: 403 },
      );
    }
  }

  const uploadError = await validateProjectUploads(b, creatorId!);
  if (uploadError) return uploadError;
  const base = slugify(b.title) || "project";
  const slug = `${base}-${creatorId!.slice(0, 6)}-${Date.now().toString(36)}`;

  const passwordPatch = await projectPasswordPatch(b.filePrivacy, b.filePassword);
  const project = await prisma.project.create({
    omit: { filePassword: true },
    data: {
      slug,
      creatorId: creatorId!,
      ...projectScalarData(b),
      ...passwordPatch,
      ...projectNestedCreateData(b),
    },
  });

  return NextResponse.json({ data: project }, { status: 201 });
}
