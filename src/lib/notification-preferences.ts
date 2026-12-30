import type { PrismaClient, Prisma } from "@/generated/prisma/client";

type Client = PrismaClient | Prisma.TransactionClient;

export type NotificationAudience = "creator" | "organizer";

function parseDisabled(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

/**
 * Whether a given user still wants notifications for `category` in the given
 * dashboard. Absence of a preference row means "everything on" — the same
 * default the app had before per-category preferences existed — so a missing
 * row (or an unparseable value) resolves to `true`.
 *
 * `category` is the toggle key from the dashboard Notifications panels
 * (`OrgNotificationsPanel` / `NotificationsPanel`).
 */
export async function isNotificationCategoryEnabled(
  client: Client,
  userId: string,
  audience: NotificationAudience,
  category: string,
): Promise<boolean> {
  const pref = await client.notificationPreference.findUnique({
    where: { userId_audience: { userId, audience } },
    select: { disabledCategories: true },
  });
  if (!pref) return true;
  return !parseDisabled(pref.disabledCategories).includes(category);
}

/** Same check keyed by e-mail address — for send sites (e.g. ticket booking
 * confirmations) that only know the recipient's e-mail, not a user id. An
 * address that matches no account resolves to `true` (guests always get the
 * mail). */
export async function isNotificationCategoryEnabledForEmail(
  client: Client,
  email: string,
  audience: NotificationAudience,
  category: string,
): Promise<boolean> {
  const user = await client.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) return true;
  return isNotificationCategoryEnabled(client, user.id, audience, category);
}

/**
 * The address a user's notification e-mails should go to: their per-dashboard
 * override if set, otherwise their account login e-mail.
 */
export async function getNotificationEmail(
  client: Client,
  userId: string,
  audience: NotificationAudience,
): Promise<string | null> {
  const [pref, user] = await Promise.all([
    client.notificationPreference.findUnique({
      where: { userId_audience: { userId, audience } },
      select: { notifyEmail: true },
    }),
    client.user.findUnique({ where: { id: userId }, select: { email: true } }),
  ]);
  return pref?.notifyEmail || user?.email || null;
}

/**
 * Bulk version of {@link isNotificationCategoryEnabled} for fan-out sends
 * (digests, sweeps) — one preferences query instead of one per user. Returns
 * the subset of `users` that still want `category` for the given audience.
 */
export async function filterUsersEnabledForCategory<T extends { id: string }>(
  client: Client,
  users: T[],
  audience: NotificationAudience,
  category: string,
): Promise<T[]> {
  if (users.length === 0) return [];
  const prefs = await client.notificationPreference.findMany({
    where: { audience, userId: { in: users.map((u) => u.id) } },
    select: { userId: true, disabledCategories: true },
  });
  const disabledUserIds = new Set(
    prefs.filter((p) => parseDisabled(p.disabledCategories).includes(category)).map((p) => p.userId),
  );
  return users.filter((u) => !disabledUserIds.has(u.id));
}

/** As {@link getNotificationEmail} but keyed by the recipient's current e-mail
 * (for guest-capable send sites). Falls back to the passed address when it
 * matches no account. */
export async function resolveNotificationEmail(
  client: Client,
  email: string,
  audience: NotificationAudience,
): Promise<string> {
  const user = await client.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) return email;
  return (await getNotificationEmail(client, user.id, audience)) ?? email;
}
