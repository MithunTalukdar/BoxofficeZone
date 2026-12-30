export type DiscountCodeRow = {
  status: string;
  expiryDate: Date | null;
  maxUses: number | null;
  currentUses: number;
  appliesTo: string;
};

export function isDiscountCodeUsable(code: DiscountCodeRow, context: "tickets" | "submissions") {
  if (code.status !== "active") return false;
  if (code.expiryDate && code.expiryDate.getTime() < Date.now()) return false;
  if (code.maxUses !== null && code.currentUses >= code.maxUses) return false;
  if (!(code.appliesTo === context || code.appliesTo === "both")) return false;
  return true;
}
