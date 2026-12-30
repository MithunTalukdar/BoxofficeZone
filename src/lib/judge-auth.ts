import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth, prisma } from "@/lib/auth";
import { getActiveContext } from "@/lib/acting-context";

export async function requireJudge() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return {
      session: null,
      judge: null,
      error: NextResponse.json(
        { error: { code: "UNAUTHENTICATED", message: "You must be signed in." } },
        { status: 401 },
      ),
    };
  }
  if (session.user.suspended || !session.user.hasJudgeAccess) {
    return {
      session: null,
      judge: null,
      error: NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Judge access required." } },
        { status: 403 },
      ),
    };
  }

  const context = await getActiveContext(session.user.id);
  const judges = await prisma.judge.findMany({
    where: {
      userId: session.user.id,
      isActive: true,
      ...(context?.type === "judge" ? { id: context.judgeId } : {}),
      festival: { suspended: false },
    },
    take: 2,
  });
  const judge = judges.length === 1 ? judges[0] : null;
  if (!judge) {
    return {
      session: null,
      judge: null,
      error: NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Judge access required." } },
        { status: 403 },
      ),
    };
  }

  return { session, judge, error: null };
}
