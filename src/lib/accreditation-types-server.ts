import { prisma } from "@/lib/auth";

export type AccreditationType = {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  logo: string | null;
  accentColorFrom: string;
  accentColorTo: string;
  sortOrder: number;
};

export async function getAccreditationTypes(): Promise<AccreditationType[]> {
  return prisma.accreditationType.findMany({ orderBy: { sortOrder: "asc" } });
}
