import { prisma } from "@/lib/auth";
import { kvGet, kvSet } from "@/lib/server/boz-store";

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "tempmail.com",
  "10minutemail.com",
  "yopmail.com",
  "throwawaymail.com",
  "trashmail.com",
]);

export type FraudSignal = {
  id: string;
  kind: "disposable_email" | "duplicate_project_title" | "high_refund_rate" | "rapid_submissions";
  severity: "low" | "medium" | "high";
  score: number;
  subjectLabel: string;
  detail: string;
  detectedAt: string;
  status: "open" | "cleared" | "flagged";
};

export async function runFraudScan(): Promise<FraudSignal[]> {
  const savedDecisions = (await kvGet<Record<string, "open" | "cleared" | "flagged">>("fraud", "decisions")) ?? {};
  const nowIso = new Date().toISOString();
  const signals: FraudSignal[] = [];

  // 1. Disposable email check on recent users
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, suspended: true },
    orderBy: { createdAt: "desc" },
    take: 250,
  });
  for (const u of users) {
    const domain = u.email.split("@")[1]?.toLowerCase() ?? "";
    if (DISPOSABLE_DOMAINS.has(domain)) {
      const id = `disp:${u.id}`;
      signals.push({
        id,
        kind: "disposable_email",
        severity: "high",
        score: 80,
        subjectLabel: `${u.name || u.email} (${u.email})`,
        detail: `Registered using disposable email domain "${domain}".`,
        detectedAt: nowIso,
        status: savedDecisions[id] ?? "open",
      });
    }
  }

  // 2. Duplicate project titles across distinct creators
  const projects = await prisma.project.findMany({
    select: { id: true, title: true, creatorId: true },
    orderBy: { createdAt: "desc" },
    take: 400,
  });
  const titleOwners = new Map<string, Set<string>>();
  for (const p of projects) {
    const norm = p.title.trim().toLowerCase();
    if (norm.length < 4) continue;
    const set = titleOwners.get(norm) ?? new Set<string>();
    set.add(p.creatorId);
    titleOwners.set(norm, set);
  }
  for (const [normTitle, owners] of titleOwners) {
    if (owners.size >= 2) {
      const id = `dup-title:${normTitle}`;
      signals.push({
        id,
        kind: "duplicate_project_title",
        severity: "medium",
        score: 55,
        subjectLabel: `"${normTitle}"`,
        detail: `Same project title submitted across ${owners.size} distinct creator accounts.`,
        detectedAt: nowIso,
        status: savedDecisions[id] ?? "open",
      });
    }
  }

  // 3. Rapid submission bursts (10+ submissions from same project within 24h)
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentSubs = await prisma.submission.findMany({
    where: { submittedAt: { gte: dayAgo } },
    select: { projectId: true, festivalId: true },
  });
  const burstMap = new Map<string, number>();
  for (const s of recentSubs) {
    burstMap.set(s.projectId, (burstMap.get(s.projectId) ?? 0) + 1);
  }
  for (const [projectId, count] of burstMap) {
    if (count >= 10) {
      const id = `burst:${projectId}`;
      signals.push({
        id,
        kind: "rapid_submissions",
        severity: "medium",
        score: 60,
        subjectLabel: `Project ${projectId}`,
        detail: `${count} festival submissions placed within the last 24 hours.`,
        detectedAt: nowIso,
        status: savedDecisions[id] ?? "open",
      });
    }
  }

  return signals.sort((a, b) => b.score - a.score);
}

export async function setFraudDecision(id: string, status: "open" | "cleared" | "flagged") {
  const decisions = (await kvGet<Record<string, "open" | "cleared" | "flagged">>("fraud", "decisions")) ?? {};
  decisions[id] = status;
  await kvSet("fraud", "decisions", decisions);
  return { id, status };
}
