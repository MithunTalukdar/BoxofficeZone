import type { Prisma } from "@/generated/prisma/client";
import { HOME_SLOTS, type HomeSlotId } from "@/lib/home-slots";

// Serialise changes to a list even when it has no entries yet.
export async function lockHomeSlot(tx: Prisma.TransactionClient, slot: HomeSlotId) {
  await tx.$executeRaw`INSERT INTO home_slot_capacity (slot, capacity)
    VALUES (${slot}, ${HOME_SLOTS[slot].max}) ON CONFLICT (slot) DO NOTHING`;
  const [row] = await tx.$queryRaw<{ capacity: number }[]>`SELECT capacity FROM home_slot_capacity WHERE slot = ${slot} FOR UPDATE`;
  return row.capacity;
}
