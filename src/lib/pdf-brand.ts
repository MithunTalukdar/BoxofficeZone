"use client";

let cachedLogo: Promise<HTMLImageElement | null> | null = null;

export function loadBrandLogo(): Promise<HTMLImageElement | null> {
  if (!cachedLogo) {
    cachedLogo = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = "/Boxofficezoneicon.png";
    });
  }
  return cachedLogo;
}

export const LOGO_ASPECT = 150 / 129;
