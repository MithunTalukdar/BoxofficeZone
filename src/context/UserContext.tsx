"use client";

import { createContext, useContext, useState, useEffect, useLayoutEffect } from "react";
import { clearUpgradeOfferDismissals } from "@/lib/upgrade-offer";
import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { accountEntry } from "@/lib/workspace-theme";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface User {
  name: string;
  email: string;
  role: "creator" | "organizer";
  image: string;
  id: string;
  hasOrganizerAccount?: boolean;
  hasJudgeAccess?: boolean;
  // True when this account is an active member of at least one Team & Roles
  // team (i.e. has real login access to an organizer-dashboard it doesn't
  // own). Lets a team member into /organizer-dashboard even though `role`
  // (the personal creator/organizer UI toggle) is still "creator".
  hasOrganizerTeamAccess?: boolean;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  // Set when this session is an admin impersonating this account (see
  // src/lib/auth-impersonation-plugin.ts) — holds the impersonating admin's
  // user id. Drives the "Impersonating…" banner.
  impersonatedBy?: string | null;
}

interface UserContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({
  children,
  initialUser,
  initialTheme,
}: {
  children: React.ReactNode;
  initialUser: User | null;
  initialTheme: "light" | "dark";
}) {
  const [user, setUserState] = useState<User | null>(initialUser);
  const [theme, setThemeState] = useState<"light" | "dark">(initialTheme);
  const pathname = usePathname();
  const workspace = !!user && !accountEntry.test(pathname);
  const preferDark = workspace || pathname === "/creator-dashboard";

  const setUser = (newUser: User | null) => {
    setUserState(newUser);
  };

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setThemeState(nextTheme);
    try { localStorage.setItem("theme", nextTheme); } catch { /* Cookies still work in restricted storage contexts. */ }
    document.cookie = `theme=${nextTheme}; path=/; max-age=31536000; SameSite=Lax`;
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  // Signed out (sign-out reloads the page with no user) — forget dismissed
  // upgrade offers so the next sign-in shows the dashboard offer again.
  useEffect(() => {
    if (!user) clearUpgradeOfferDismissals();
  }, [user]);

  useIsomorphicLayoutEffect(() => {
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const syncTheme = () => {
      let saved = document.cookie.match(/(?:^|; )theme=(dark|light)(?:;|$)/)?.[1];
      try { saved = localStorage.getItem("theme") || saved; } catch { /* use cookie */ }
      const dark = saved === "dark" || (saved !== "light" && (preferDark || system.matches));
      document.documentElement.classList.toggle("dark", dark);
      setThemeState(dark ? "dark" : "light");
    };
    syncTheme();
    system.addEventListener("change", syncTheme);
    window.addEventListener("storage", syncTheme);
    return () => {
      system.removeEventListener("change", syncTheme);
      window.removeEventListener("storage", syncTheme);
    };
  }, [preferDark]);

  return (
    <UserContext.Provider value={{ user, setUser, theme, toggleTheme }}>
      {/* A marker keeps body portals in scope without adding a layout or stacking context. */}
      <span hidden data-app-hub={workspace ? "" : undefined} />
      <MotionConfig reducedMotion={workspace ? "user" : "never"}>{children}</MotionConfig>
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}
