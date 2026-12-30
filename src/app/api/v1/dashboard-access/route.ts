import { NextResponse } from "next/server";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { workspaceTools } from "@/lib/server/plan-access";

export async function GET(request: Request) {
  const role = new URL(request.url).searchParams.get("role");
  if (role !== "creator" && role !== "organizer") return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  const access = role === "creator"
    ? await requireCreatorAccess("settings", "none")
    : await requireOrganizerAccess("settings", "none");
  if (access.error) return access.error;
  const id = "creatorId" in access ? access.creatorId! : access.organizerId!;
  return NextResponse.json({ data: await workspaceTools(id, role) }, { headers: { "Cache-Control": "private, no-store" } });
}
