import { prisma } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

export type UrlChangeKind = "festival-slug" | "creator-username" | "project-slug" | "ticket-url";

const KIND_LABEL: Record<UrlChangeKind, string> = {
  "festival-slug": "festival URL",
  "creator-username": "profile URL",
  "project-slug": "project URL",
  "ticket-url": "ticket page URL",
};

export function slugifyValue(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

type EntityInfo = { currentValue: string; changedOnce: boolean; ownerUserId: string };

type RequestRow = {
  id: string;
  status: string;
  currentValue: string;
  requestedValue: string;
  submittedAt: Date;
  reviewNote: string | null;
  reviewedAt: Date | null;
};

async function loadEntity(kind: UrlChangeKind, entityId: string): Promise<EntityInfo | null> {
  switch (kind) {
    case "festival-slug": {
      const f = await prisma.festival.findUnique({ where: { id: entityId }, select: { slug: true, slugChangedOnce: true, organizerId: true } });
      return f ? { currentValue: f.slug, changedOnce: f.slugChangedOnce, ownerUserId: f.organizerId } : null;
    }
    case "creator-username": {
      const p = await prisma.creatorProfile.findUnique({ where: { userId: entityId }, select: { username: true, usernameChangedOnce: true } });
      return p ? { currentValue: p.username, changedOnce: p.usernameChangedOnce, ownerUserId: entityId } : null;
    }
    case "project-slug": {
      const p = await prisma.project.findUnique({ where: { id: entityId }, select: { slug: true, slugChangedOnce: true, creatorId: true } });
      return p ? { currentValue: p.slug, changedOnce: p.slugChangedOnce, ownerUserId: p.creatorId } : null;
    }
    case "ticket-url": {
      const f = await prisma.festival.findUnique({ where: { id: entityId }, select: { ticketUrlSlug: true, ticketUrlChangedOnce: true, organizerId: true } });
      return f ? { currentValue: f.ticketUrlSlug ?? "", changedOnce: f.ticketUrlChangedOnce, ownerUserId: f.organizerId } : null;
    }
  }
}

async function isTaken(kind: UrlChangeKind, value: string, selfEntityId: string): Promise<boolean> {
  switch (kind) {
    case "festival-slug": {
      const existing = await prisma.festival.findUnique({ where: { slug: value }, select: { id: true } });
      return !!existing && existing.id !== selfEntityId;
    }
    case "creator-username": {
      const existing = await prisma.creatorProfile.findUnique({ where: { username: value }, select: { userId: true } });
      return !!existing && existing.userId !== selfEntityId;
    }
    case "project-slug": {
      const existing = await prisma.project.findUnique({ where: { slug: value }, select: { id: true } });
      return !!existing && existing.id !== selfEntityId;
    }
    case "ticket-url": {
      const existing = await prisma.festival.findUnique({ where: { ticketUrlSlug: value }, select: { id: true } });
      return !!existing && existing.id !== selfEntityId;
    }
  }
}

async function generateUnique(kind: UrlChangeKind, base: string, selfEntityId: string): Promise<string> {
  const cleanBase = base || `${kind}-${Date.now()}`;
  for (let n = 2; n <= 6; n++) {
    const candidate = `${cleanBase}-${n}`;
    if (!(await isTaken(kind, candidate, selfEntityId))) return candidate;
  }
  return `${cleanBase}-${Math.floor(1000 + Math.random() * 9000)}`;
}

async function applyValue(kind: UrlChangeKind, entityId: string, value: string): Promise<void> {
  switch (kind) {
    case "festival-slug":
      await prisma.festival.update({ where: { id: entityId }, data: { slug: value, slugChangedOnce: true } });
      return;
    case "creator-username":
      await prisma.creatorProfile.update({ where: { userId: entityId }, data: { username: value, usernameChangedOnce: true } });
      return;
    case "project-slug":
      await prisma.project.update({ where: { id: entityId }, data: { slug: value, slugChangedOnce: true } });
      return;
    case "ticket-url":
      await prisma.festival.update({ where: { id: entityId }, data: { ticketUrlSlug: value, ticketUrlChangedOnce: true } });
      return;
  }
}

async function findRequestByEntity(kind: UrlChangeKind, entityId: string): Promise<RequestRow | null> {
  switch (kind) {
    case "festival-slug":
      return prisma.festivalSlugChangeRequest.findUnique({ where: { festivalId: entityId } });
    case "creator-username":
      return prisma.creatorUsernameChangeRequest.findUnique({ where: { userId: entityId } });
    case "project-slug":
      return prisma.projectSlugChangeRequest.findUnique({ where: { projectId: entityId } });
    case "ticket-url":
      return prisma.festivalTicketUrlChangeRequest.findUnique({ where: { festivalId: entityId } });
  }
}

async function findRequestById(kind: UrlChangeKind, requestId: string): Promise<(RequestRow & { entityId: string }) | null> {
  switch (kind) {
    case "festival-slug": {
      const r = await prisma.festivalSlugChangeRequest.findUnique({ where: { id: requestId } });
      return r ? { ...r, entityId: r.festivalId } : null;
    }
    case "creator-username": {
      const r = await prisma.creatorUsernameChangeRequest.findUnique({ where: { id: requestId } });
      return r ? { ...r, entityId: r.userId } : null;
    }
    case "project-slug": {
      const r = await prisma.projectSlugChangeRequest.findUnique({ where: { id: requestId } });
      return r ? { ...r, entityId: r.projectId } : null;
    }
    case "ticket-url": {
      const r = await prisma.festivalTicketUrlChangeRequest.findUnique({ where: { id: requestId } });
      return r ? { ...r, entityId: r.festivalId } : null;
    }
  }
}

async function upsertRequest(kind: UrlChangeKind, entityId: string, currentValue: string, requestedValue: string): Promise<void> {
  switch (kind) {
    case "festival-slug":
      await prisma.festivalSlugChangeRequest.upsert({
        where: { festivalId: entityId },
        create: { festivalId: entityId, currentValue, requestedValue },
        update: { currentValue, requestedValue, status: "pending", reviewedAt: null, reviewedById: null, reviewNote: null },
      });
      return;
    case "creator-username":
      await prisma.creatorUsernameChangeRequest.upsert({
        where: { userId: entityId },
        create: { userId: entityId, currentValue, requestedValue },
        update: { currentValue, requestedValue, status: "pending", reviewedAt: null, reviewedById: null, reviewNote: null },
      });
      return;
    case "project-slug":
      await prisma.projectSlugChangeRequest.upsert({
        where: { projectId: entityId },
        create: { projectId: entityId, currentValue, requestedValue },
        update: { currentValue, requestedValue, status: "pending", reviewedAt: null, reviewedById: null, reviewNote: null },
      });
      return;
    case "ticket-url":
      await prisma.festivalTicketUrlChangeRequest.upsert({
        where: { festivalId: entityId },
        create: { festivalId: entityId, currentValue, requestedValue },
        update: { currentValue, requestedValue, status: "pending", reviewedAt: null, reviewedById: null, reviewNote: null },
      });
      return;
  }
}

async function deleteRequest(kind: UrlChangeKind, entityId: string): Promise<void> {
  switch (kind) {
    case "festival-slug":
      await prisma.festivalSlugChangeRequest.delete({ where: { festivalId: entityId } });
      return;
    case "creator-username":
      await prisma.creatorUsernameChangeRequest.delete({ where: { userId: entityId } });
      return;
    case "project-slug":
      await prisma.projectSlugChangeRequest.delete({ where: { projectId: entityId } });
      return;
    case "ticket-url":
      await prisma.festivalTicketUrlChangeRequest.delete({ where: { festivalId: entityId } });
      return;
  }
}

async function updateRequestDecision(
  kind: UrlChangeKind,
  requestId: string,
  data: { status: string; reviewedById: string; reviewedAt: Date; reviewNote: string | null; requestedValue?: string },
): Promise<void> {
  switch (kind) {
    case "festival-slug":
      await prisma.festivalSlugChangeRequest.update({ where: { id: requestId }, data });
      return;
    case "creator-username":
      await prisma.creatorUsernameChangeRequest.update({ where: { id: requestId }, data });
      return;
    case "project-slug":
      await prisma.projectSlugChangeRequest.update({ where: { id: requestId }, data });
      return;
    case "ticket-url":
      await prisma.festivalTicketUrlChangeRequest.update({ where: { id: requestId }, data });
      return;
  }
}

export type UrlChangeRequestState = {
  changedOnce: boolean;
  currentValue: string;
  pending: { requestedValue: string; submittedAt: Date } | null;
  lastDecision: { status: string; requestedValue: string; reviewNote: string | null; reviewedAt: Date | null } | null;
};

export async function getUrlChangeState(kind: UrlChangeKind, entityId: string): Promise<UrlChangeRequestState | null> {
  const entity = await loadEntity(kind, entityId);
  if (!entity) return null;

  const request = await findRequestByEntity(kind, entityId);

  return {
    changedOnce: entity.changedOnce,
    currentValue: entity.currentValue,
    pending: request && request.status === "pending" ? { requestedValue: request.requestedValue, submittedAt: request.submittedAt } : null,
    lastDecision: request && request.status !== "pending"
      ? { status: request.status, requestedValue: request.requestedValue, reviewNote: request.reviewNote, reviewedAt: request.reviewedAt }
      : null,
  };
}

export type SubmitUrlChangeResult =
  | { outcome: "noop"; value: string }
  | { outcome: "applied"; value: string }
  | { outcome: "requested"; value: string }
  | { outcome: "taken" }
  | { outcome: "invalid" };

// The core "first change free, everything after that needs a request" rule —
// shared by the festival/creator/project flows. Never applies a value
// without either confirming this is the entity's first-ever change, or an
// admin later approving it via decideUrlChange.
export async function submitUrlChange(kind: UrlChangeKind, entityId: string, requestedRaw: string): Promise<SubmitUrlChangeResult> {
  const requested = slugifyValue(requestedRaw);
  if (!requested) return { outcome: "invalid" };

  const entity = await loadEntity(kind, entityId);
  if (!entity) return { outcome: "invalid" };
  if (requested === entity.currentValue) return { outcome: "noop", value: entity.currentValue };
  if (await isTaken(kind, requested, entityId)) return { outcome: "taken" };

  if (!entity.changedOnce) {
    await applyValue(kind, entityId, requested);
    return { outcome: "applied", value: requested };
  }

  await upsertRequest(kind, entityId, entity.currentValue, requested);
  return { outcome: "requested", value: requested };
}

export async function cancelUrlChange(kind: UrlChangeKind, entityId: string): Promise<boolean> {
  const request = await findRequestByEntity(kind, entityId);
  if (!request || request.status !== "pending") return false;
  await deleteRequest(kind, entityId);
  return true;
}

export async function decideUrlChange(
  kind: UrlChangeKind,
  requestId: string,
  adminId: string,
  status: "approved" | "rejected",
  reviewNote?: string,
): Promise<{ appliedValue: string | null } | null> {
  const request = await findRequestById(kind, requestId);
  if (!request || request.status !== "pending") return null;

  const entityId = request.entityId;
  let appliedValue: string | null = null;

  if (status === "approved") {
    // Availability can have drifted since the request was filed — never
    // blindly write the originally-requested value without re-checking.
    let value = request.requestedValue;
    if (await isTaken(kind, value, entityId)) {
      value = await generateUnique(kind, value, entityId);
    }
    await applyValue(kind, entityId, value);
    appliedValue = value;
  }

  await updateRequestDecision(kind, requestId, {
    status,
    reviewedById: adminId,
    reviewedAt: new Date(),
    reviewNote: reviewNote ?? null,
    ...(appliedValue ? { requestedValue: appliedValue } : {}),
  });

  const entity = await loadEntity(kind, entityId);
  if (entity) {
    await createNotification(prisma, {
      userId: entity.ownerUserId,
      source: "Super Admin",
      title: status === "approved" ? "URL Change Approved" : "URL Change Rejected",
      body: status === "approved"
        ? `Your ${KIND_LABEL[kind]} change to "${appliedValue}" has been approved.`
        : `Your requested ${KIND_LABEL[kind]} change was rejected${reviewNote ? `: ${reviewNote}` : "."}`,
      audience: kind === "festival-slug" || kind === "ticket-url" ? "organizer" : "creator",
    }).catch(() => {});
  }

  return { appliedValue };
}

// Ticket URLs start out auto-derived from the festival's name (never a
// manual choice), so this is called lazily wherever the ticket URL is first
// read/needed instead of at some fixed "creation" moment — it does NOT
// touch ticketUrlChangedOnce, so the organizer's one free manual change is
// still available afterward via submitUrlChange("ticket-url", ...).
export async function ensureTicketUrlSlug(festivalId: string, festivalName: string): Promise<string> {
  const existing = await prisma.festival.findUnique({ where: { id: festivalId }, select: { ticketUrlSlug: true } });
  if (existing?.ticketUrlSlug) return existing.ticketUrlSlug;

  const base = slugifyValue(festivalName);
  const slug = !base || (await isTaken("ticket-url", base, festivalId))
    ? await generateUnique("ticket-url", base, festivalId)
    : base;

  await prisma.festival.update({ where: { id: festivalId }, data: { ticketUrlSlug: slug } });
  return slug;
}
