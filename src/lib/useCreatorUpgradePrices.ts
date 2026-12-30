"use client";

import { useEffect, useState } from "react";
import { MEMBERSHIP_UPGRADE_PRICE } from "@/lib/membership-pricing";

export type CreatorUpgradePrices = Record<"Pro" | "Premium", number>;

/** Fetches the live creator monthly plan prices configured by Super Admin in
 * Admin → Pricing (`/api/v1/pricing/membership?role=creator`), falling back to
 * the built-in `MEMBERSHIP_UPGRADE_PRICE` defaults while loading or offline. */
export function useCreatorUpgradePrices(): CreatorUpgradePrices {
  const [prices, setPrices] = useState<CreatorUpgradePrices>(MEMBERSHIP_UPGRADE_PRICE);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/pricing/membership?role=creator")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.data) return;
        const pro = Number(json.data.pro?.monthly);
        const premium = Number(json.data.premium?.monthly);
        if (Number.isFinite(pro) && pro >= 0 && Number.isFinite(premium) && premium >= 0) {
          setPrices({ Pro: pro, Premium: premium });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return prices;
}
