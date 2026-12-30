import { NextResponse } from "next/server";
import { getAccreditationTypes } from "@/lib/accreditation-types-server";
import { jsonMedia } from "@/lib/media-externalize";

// Public reference-data endpoint — the catalog of festival accreditation
// badges (Academy Award, BAFTA, FIAPF, etc.) an organizer can select from in
// Manage Festival. No auth required (read-only), managed from the admin
// panel's "Accreditation Types" section. Same pattern as /api/v1/event-types.
export async function GET() {
  const types = await getAccreditationTypes();
  return jsonMedia({ data: types });
}
