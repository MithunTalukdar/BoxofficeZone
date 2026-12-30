"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { higherTier, tierRank, type MembershipTier } from "@/lib/membership-pricing";

export type CartCategory = {
  id: string;
  name: string;
  // The underlying FestivalDeadline's id, so checkout can tell the server
  // exactly which round was picked and get priced/gated accordingly (see
  // CategoryDeadlinePrice). Undefined for older cart entries.
  deadlineId?: string;
  deadlineLabel: string;
  deadlineDate: string;
  /** Which tier's price the creator chose to pay — may be above their actual membership. */
  tier: "Standard" | "Pro" | "Premium";
  /** Price the creator pays for the chosen tier (the Student price when `asStudent`). */
  price: number;
  /** Submitting at the Student rate — the institute ID card is attached at checkout. */
  asStudent?: boolean;
  standardPrice: number;
  proPrice: number;
  premiumPrice: number;
  /** Entered at "submit to this category" time when it requires one — held
   * here only until checkout submits it (see submission-checkout's POST). */
  password?: string;
};

export type CartItem = {
  id: string;
  festivalId: string | number;
  festivalSlug?: string;
  festivalName: string;
  festivalLogo?: string;
  projectId: string;
  projectTitle: string;
  projectCover?: string;
  /** The festival's own set currency (bare ISO code) — prices in `categories`
   * are in this currency. Used by the checkout to show/charge region-wise. */
  festivalCurrency?: string;
  categories: CartCategory[];
  coverLetter?: string;
  // Answers to this festival's SubmissionForm, filled in during the modal's
  // "form" step — see src/lib/submission-form-config.ts. Held here only
  // until checkout submits it, same as coverLetter.
  customFormAnswers?: Record<string, string>;
  addedAt: number;
};

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "id" | "addedAt">) => CartItem;
  removeItem: (id: string) => void;
  updateItem: (id: string, patch: Partial<CartItem>) => void;
  clearCart: () => void;
  /** Bulk-apply a tier to every category in the cart (only raising, never
   * lowering, an individual category's already-picked tier). */
  applyMembershipUpgrade: (tier: "Pro" | "Premium") => void;
  /** Reset every category back to its Standard price. */
  removeMembershipUpgrade: () => void;
  itemCount: number;
  categoryCount: number;
  subtotal: number;
  /** Highest tier price picked across all categories in the cart — if above
   * the creator's actual membership, a bundled upgrade fee applies. */
  requestedTier: MembershipTier;
  hydrated: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);
const STORAGE_KEY = "bofz_submission_cart";

/** Cart items persist in localStorage across the whole app lifetime, so a
 * shape added mid-development (e.g. new CartCategory fields) can leave older
 * saved items with missing/undefined values — which then silently poison
 * arithmetic (NaN) instead of throwing. Backfill sane defaults on load. */
function normalizeCategory(c: Partial<CartCategory> & { id: string; name: string; price: number }): CartCategory {
  const standardPrice = c.standardPrice ?? c.price;
  return {
    id: c.id,
    name: c.name,
    deadlineId: c.deadlineId,
    deadlineLabel: c.deadlineLabel ?? "",
    deadlineDate: c.deadlineDate ?? "",
    tier: c.tier ?? "Standard",
    price: c.price,
    standardPrice,
    proPrice: c.proPrice ?? standardPrice,
    premiumPrice: c.premiumPrice ?? standardPrice,
    password: c.password,
  };
}
function normalizeItem(item: CartItem): CartItem {
  return {
    ...item,
    festivalCurrency: item.festivalCurrency ?? "USD",
    categories: (item.categories ?? []).map(normalizeCategory),
  };
}

const emptyCart: CartItem[] = [];
const subscribeHydration = () => () => {};
function readStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return (JSON.parse(raw) as CartItem[]).map(normalizeItem);
  } catch {
    // Malformed or unavailable browser storage.
  }
  return [];
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const hydrated = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const [cart, setItems] = useState<CartItem[]>(readStoredCart);
  // Keep server markup stable until React has finished hydration.
  const items = hydrated ? cart : emptyCart;

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable — cart just won't persist */
    }
  }, [items, hydrated]);

  const addItem: CartContextType["addItem"] = (item) => {
    const newItem: CartItem = {
      ...item,
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      addedAt: Date.now(),
    };
    // Merge into the entry for this project + festival if there already is
    // one, instead of appending a second copy. A project can only be
    // submitted to a given category once (the API rejects a repeat), so two
    // cart entries for the same pair could never both succeed — and because
    // checkout fires one request per (item x category) in parallel, they
    // raced each other past the API's duplicate check and created two
    // submissions for the same category. Categories are unioned by id, with
    // the newer pick winning so a re-add can still upgrade the tier.
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => String(i.festivalId) === String(newItem.festivalId) && i.projectId === newItem.projectId,
      );
      if (idx === -1) return [...prev, newItem];

      const existing = prev[idx];
      const merged = new Map(existing.categories.map((c) => [c.id, c]));
      for (const c of newItem.categories) merged.set(c.id, c);

      const next = [...prev];
      next[idx] = {
        ...existing,
        // Anything the creator just filled in wins over what was stored.
        coverLetter: newItem.coverLetter ?? existing.coverLetter,
        customFormAnswers: newItem.customFormAnswers ?? existing.customFormAnswers,
        festivalCurrency: newItem.festivalCurrency ?? existing.festivalCurrency,
        categories: [...merged.values()],
      };
      return next;
    });
    // Best-effort mirror for the 24h cart-abandonment reminder (see
    // src/lib/server/cart-reminders.ts) — localStorage stays the source of
    // truth for the cart itself, so a failure here never blocks the add.
    fetch("/api/v1/creator/cart-items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        festivalId: String(newItem.festivalId),
        festivalName: newItem.festivalName,
        projectId: newItem.projectId,
        projectTitle: newItem.projectTitle,
      }),
    }).catch(() => {});
    return newItem;
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const removed = prev.find((i) => i.id === id);
      if (removed) {
        fetch("/api/v1/creator/cart-items", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ festivalId: String(removed.festivalId), projectId: removed.projectId }),
        }).catch(() => {});
      }
      return prev.filter((i) => i.id !== id);
    });
  };
  const updateItem = (id: string, patch: Partial<CartItem>) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  const clearCart = () => {
    setItems([]);
    fetch("/api/v1/creator/cart-items", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => {});
  };

  const priceForCategoryTier = (c: CartCategory, tier: MembershipTier) =>
    tier === "Premium" ? c.premiumPrice : tier === "Pro" ? c.proPrice : c.standardPrice;

  const applyMembershipUpgrade = (tier: "Pro" | "Premium") => {
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        categories: item.categories.map((c) =>
          tierRank(tier) > tierRank(c.tier) ? { ...c, tier, price: priceForCategoryTier(c, tier) } : c,
        ),
      })),
    );
  };

  const removeMembershipUpgrade = () => {
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        categories: item.categories.map((c) => ({ ...c, tier: "Standard" as const, price: c.standardPrice })),
      })),
    );
  };

  const itemCount = items.length;
  const categoryCount = items.reduce((sum, i) => sum + i.categories.length, 0);
  const subtotal = items.reduce((sum, i) => sum + i.categories.reduce((s, c) => s + c.price, 0), 0);
  const requestedTier = items.reduce<MembershipTier>(
    (acc, item) => item.categories.reduce((a, c) => higherTier(a, c.tier), acc),
    "Standard",
  );

  return (
    <CartContext.Provider
      value={{
        items, addItem, removeItem, updateItem, clearCart,
        applyMembershipUpgrade, removeMembershipUpgrade,
        itemCount, categoryCount, subtotal, requestedTier, hydrated,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
