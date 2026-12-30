import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { PROJECT_FULL_INCLUDE, mapProjectForDisplay } from "@/lib/project-mapper";
import { logActivity, requestMeta } from "@/lib/activity-log";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("creators", "view");
  if (error) return error;

  const { id } = await params;

  const creator = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      image: true,
      role: true,
      creatorMembership: true,
      hasOrganizerAccount: true,
      suspended: true,
      createdAt: true,
      creatorProfile: {
        include: {
          socialLinks: true,
          education: { orderBy: { sortOrder: "asc" } },
          news: { orderBy: { sortOrder: "asc" } },
          attachments: { orderBy: { sortOrder: "asc" } },
          gallery: { orderBy: { sortOrder: "asc" } },
        },
      },
      _count: {
        select: {
          projects: true,
          submissionsAsCreator: true,
        },
      },
    },
  });

  if (!creator || !creator.creatorProfile) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Creator not found." } }, { status: 404 });
  }

  const projects = await prisma.project.findMany({
    where: { creatorId: id },
    orderBy: { createdAt: "desc" },
    include: PROJECT_FULL_INCLUDE,
  });

  const submissions = await prisma.submission.findMany({
    where: { projectId: { in: projects.map((p) => p.id) } },
    select: { projectId: true, submissionStatus: true, selectionStatus: true },
  });

  const statsByProject = new Map<string, { submissions: number; selections: number; finalists: number; honorableMentions: number; withdrawn: number; notSelected: number }>();
  for (const s of submissions) {
    const stats = statsByProject.get(s.projectId) ?? { submissions: 0, selections: 0, finalists: 0, honorableMentions: 0, withdrawn: 0, notSelected: 0 };
    stats.submissions += 1;
    if (s.selectionStatus === "Selected") stats.selections += 1;
    if (s.selectionStatus === "Finalist") stats.finalists += 1;
    if (s.selectionStatus === "Honourable Mention") stats.honorableMentions += 1;
    if (s.selectionStatus === "Not Selected") stats.notSelected += 1;
    if (s.submissionStatus === "Withdrawn") stats.withdrawn += 1;
    statsByProject.set(s.projectId, stats);
  }

  const projectData = projects.map((p) => ({
    ...mapProjectForDisplay(
      p,
      statsByProject.get(p.id) ?? { submissions: 0, selections: 0, finalists: 0, honorableMentions: 0, withdrawn: 0, notSelected: 0 },
    ),
    filePassword: "",
    screenerUrl: p.filePrivacy === "public" ? p.mainProjectUrl ?? "" : "",
    accreditations: p.accreditations,
    suspended: p.suspended,
    suspendReason: p.suspendReason,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }));

  return NextResponse.json({
    data: {
      id: creator.id,
      name: creator.name,
      email: creator.email,
      phone: creator.phone,
      image: creator.image,
      role: creator.role,
      creatorMembership: creator.creatorMembership,
      hasOrganizerAccount: creator.hasOrganizerAccount,
      suspended: creator.suspended,
      createdAt: creator.createdAt,
      profile: creator.creatorProfile,
      projectCount: creator._count.projects,
      submissionCount: creator._count.submissionsAsCreator,
      projects: projectData,
    },
  });
}

// Full-parity admin override for a creator's own profile — every field a
// creator can set themselves (src/app/creator-dashboard's Edit Profile
// panel), on any account, at any time. Separate from the lightweight
// suspend/verify toggles on PATCH /api/v1/admin/users, which stay
// unchanged for the quick-action buttons.
const listItemSchema = z.record(z.string(), z.string());

const creatorEditSchema = z.object({
  name: z.string().min(1).optional(),
  designation: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  language: z.string().nullable().optional(),
  companyName: z.string().nullable().optional(),
  companyRegistrationNumber: z.string().nullable().optional(),
  memberSince: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  postalCode: z.string().nullable().optional(),
  profileImage: z.string().nullable().optional(),
  bannerImage: z.string().nullable().optional(),
  birthDate: z.string().nullable().optional(),
  livesIn: z.string().nullable().optional(),
  gender: z.string().nullable().optional(),
  nationality: z.string().nullable().optional(),
  height: z.string().nullable().optional(),
  weight: z.string().nullable().optional(),
  zodiacSign: z.string().nullable().optional(),
  eyeColor: z.string().nullable().optional(),
  skinColor: z.string().nullable().optional(),
  married: z.string().nullable().optional(),
  children: z.string().nullable().optional(),
  customFieldLabel: z.string().nullable().optional(),
  customFieldValue: z.string().nullable().optional(),
  socialLinks: z.array(listItemSchema).optional(),
  education: z.array(listItemSchema).optional(),
  news: z.array(listItemSchema).optional(),
  attachments: z.array(listItemSchema).optional(),
  gallery: z.array(listItemSchema).optional(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("creators", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = creatorEditSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, name: true, creatorProfile: { select: { id: true } } } });
  if (!user || !user.creatorProfile) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Creator not found." } }, { status: 404 });
  }
  const profileId = user.creatorProfile.id;
  const admin = session!.user;

  await prisma.$transaction(async (tx) => {
    if (b.name !== undefined) await tx.user.update({ where: { id }, data: { name: b.name } });

    await Promise.all([
      b.socialLinks !== undefined ? tx.creatorSocialLink.deleteMany({ where: { profileId } }) : Promise.resolve(),
      b.education !== undefined ? tx.creatorEducation.deleteMany({ where: { profileId } }) : Promise.resolve(),
      b.news !== undefined ? tx.creatorNews.deleteMany({ where: { profileId } }) : Promise.resolve(),
      b.attachments !== undefined ? tx.creatorAttachment.deleteMany({ where: { profileId } }) : Promise.resolve(),
      b.gallery !== undefined ? tx.creatorGalleryImage.deleteMany({ where: { profileId } }) : Promise.resolve(),
    ]);

    await tx.creatorProfile.update({
      where: { id: profileId },
      data: {
        ...(b.designation !== undefined ? { designation: b.designation } : {}),
        ...(b.city !== undefined ? { city: b.city } : {}),
        ...(b.country !== undefined ? { country: b.country } : {}),
        ...(b.language !== undefined ? { language: b.language } : {}),
        ...(b.companyName !== undefined ? { companyName: b.companyName } : {}),
        ...(b.companyRegistrationNumber !== undefined ? { companyRegistrationNumber: b.companyRegistrationNumber } : {}),
        ...(b.memberSince !== undefined ? { memberSince: b.memberSince } : {}),
        ...(b.bio !== undefined ? { bio: b.bio } : {}),
        ...(b.phone !== undefined ? { phone: b.phone } : {}),
        ...(b.address !== undefined ? { address: b.address } : {}),
        ...(b.postalCode !== undefined ? { postalCode: b.postalCode } : {}),
        ...(b.profileImage !== undefined ? { profileImage: b.profileImage } : {}),
        ...(b.bannerImage !== undefined ? { bannerImage: b.bannerImage } : {}),
        ...(b.birthDate !== undefined ? { birthDate: b.birthDate } : {}),
        ...(b.livesIn !== undefined ? { livesIn: b.livesIn } : {}),
        ...(b.gender !== undefined ? { gender: b.gender } : {}),
        ...(b.nationality !== undefined ? { nationality: b.nationality } : {}),
        ...(b.height !== undefined ? { height: b.height } : {}),
        ...(b.weight !== undefined ? { weight: b.weight } : {}),
        ...(b.zodiacSign !== undefined ? { zodiacSign: b.zodiacSign } : {}),
        ...(b.eyeColor !== undefined ? { eyeColor: b.eyeColor } : {}),
        ...(b.skinColor !== undefined ? { skinColor: b.skinColor } : {}),
        ...(b.married !== undefined ? { married: b.married } : {}),
        ...(b.children !== undefined ? { children: b.children } : {}),
        ...(b.customFieldLabel !== undefined ? { customFieldLabel: b.customFieldLabel } : {}),
        ...(b.customFieldValue !== undefined ? { customFieldValue: b.customFieldValue } : {}),
        ...(b.socialLinks !== undefined ? { socialLinks: { create: b.socialLinks.map((s) => ({ platform: s.platform ?? "", url: s.url ?? "" })) } } : {}),
        ...(b.education !== undefined ? { education: { create: b.education.map((e) => ({ degree: e.degree ?? "", institution: e.institution ?? "", year: e.year || null, fieldOfStudy: e.fieldOfStudy || null })) } } : {}),
        ...(b.news !== undefined ? { news: { create: b.news.map((n) => ({ title: n.title ?? "", source: n.source || null, date: n.date || null, url: n.url || null, imageUrl: n.imageUrl || null })) } } : {}),
        ...(b.attachments !== undefined ? { attachments: { create: b.attachments.map((a) => ({ title: a.title ?? "", url: a.url ?? "", fileSize: a.fileSize || null, fileType: a.fileType || null })) } } : {}),
        ...(b.gallery !== undefined ? { gallery: { create: b.gallery.map((g) => ({ url: g.url ?? "" })) } } : {}),
      },
    });
  });

  await logActivity(prisma, {
    action: "admin.creator_profile_edit",
    actor: { id: admin.id, role: "admin", name: admin.name, email: admin.email },
    entityType: "User",
    entityId: id,
    summary: `${admin.name} edited ${user.name}'s creator profile.`,
    request: requestMeta(await headers()),
  });

  const updated = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true, name: true, email: true, phone: true, image: true, role: true, creatorMembership: true, hasOrganizerAccount: true, suspended: true, createdAt: true,
      creatorProfile: { include: { socialLinks: true, education: { orderBy: { sortOrder: "asc" } }, news: { orderBy: { sortOrder: "asc" } }, attachments: { orderBy: { sortOrder: "asc" } }, gallery: { orderBy: { sortOrder: "asc" } } } },
    },
  });

  return NextResponse.json({ data: { profile: updated?.creatorProfile, name: updated?.name } });
}
