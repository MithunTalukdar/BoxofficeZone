import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { getPlatformSettings } from "@/lib/platform-settings";

type DbClient = PrismaClient | Prisma.TransactionClient;

export type CartSuggestionsConfig = {
  enabled: boolean;
  mode: "auto" | "manual";
  limit: number;
  festivalIds: string[];
};

export const CART_SUGGESTIONS_DEFAULTS: CartSuggestionsConfig = { enabled: true, mode: "auto", limit: 4, festivalIds: [] };

// Admin → Cart Suggestions: controls the "Festivals you may like" strip in the cart.
export async function getCartSuggestionsConfig(db: DbClient): Promise<CartSuggestionsConfig> {
  const s = await getPlatformSettings(db);
  return {
    enabled: s.cartSuggestionsEnabled,
    mode: s.cartSuggestionsMode === "manual" ? "manual" : "auto",
    limit: s.cartSuggestionsLimit,
    festivalIds: s.cartSuggestedFestivalIds,
  };
}

export async function setCartSuggestionsConfig(db: DbClient, input: CartSuggestionsConfig) {
  const data = {
    cartSuggestionsEnabled: input.enabled,
    cartSuggestionsMode: input.mode,
    cartSuggestionsLimit: input.limit,
    cartSuggestedFestivalIds: input.festivalIds,
  };
  return db.platformSetting.upsert({ where: { id: "singleton" }, create: { id: "singleton", ...data }, update: data });
}
