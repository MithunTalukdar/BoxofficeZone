import { hashPassword, verifyPassword } from "better-auth/crypto";
import { timingSafeEqual } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";

// This field previously held plaintext. A version tag distinguishes new
// records without changing every existing project in a deployment.
const marker = "boz-file:v1:";

export async function projectPasswordPatch(privacy: string, value?: string) {
  if (privacy !== "password") return { filePassword: null };
  const password = value?.trim();
  // A blank edit keeps an existing password. Creation and changing from
  // another access mode both require a non-empty value in the route schema.
  if (!password) return {};
  return { filePassword: marker + await hashPassword(password) };
}

export async function verifyProjectPassword(
  client: Pick<PrismaClient, "project">,
  project: { id: string; filePassword: string | null },
  password: string,
): Promise<boolean> {
  const stored = project.filePassword;
  if (!stored || !password) return false;
  if (stored.startsWith(marker)) {
    return verifyPassword({ hash: stored.slice(marker.length), password }).catch(() => false);
  }
  const previous = Buffer.from(stored);
  const entered = Buffer.from(password);
  if (previous.length !== entered.length || !timingSafeEqual(previous, entered)) return false;

  // Upgrade only after a successful legacy check. A concurrent reset or
  // privacy change must win over this request.
  const result = await client.project.updateMany({
    where: { id: project.id, filePrivacy: "password", filePassword: stored },
    data: { filePassword: marker + await hashPassword(password) },
  });
  return result.count === 1;
}
