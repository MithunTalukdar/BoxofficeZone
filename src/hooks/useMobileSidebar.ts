"use client";

import { useEffect, useState } from "react";
import { useDialogSurface } from "./useDialogSurface";

export function useMobileSidebar() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const dialog = useDialogSurface(mobileSidebarOpen, () => setMobileSidebarOpen(false), "Workspace navigation");

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileSidebarOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [mobileSidebarOpen]);

  return { mobileSidebarOpen, setMobileSidebarOpen, sidebarProps: mobileSidebarOpen ? dialog : {} };
}
