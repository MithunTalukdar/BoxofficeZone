"use client";

import { useEffect, useState } from "react";
import { ListingSkeleton, PanelSkeleton } from "@/components/Skeletons";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useUser } from "@/context/UserContext";
import type { AccountRole } from "@/app/api/v1/account/roles/route";

function roleCardCopy(role: AccountRole): { title: string; subtitle: string; icon: string } {
  switch (role.type) {
    case "creator":
      return { title: "Creator", subtitle: "Submit projects and manage your own dashboard.", icon: "🎬" };
    case "creator-team":
      return { title: `${role.roleName} — ${role.creatorName}`, subtitle: "Creator Team & Roles member", icon: "🎞️" };
    case "organizer-owner":
      return { title: "Organizer", subtitle: "Manage your own festivals and workspace.", icon: "🏆" };
    case "organizer-team":
      return { title: `${role.roleName} — ${role.organizerName}`, subtitle: "Team & Roles member", icon: "🧑‍💼" };
    case "judge":
      return { title: `Judge — ${role.festivalName}`, subtitle: role.specialization, icon: "⚖️" };
    case "admin":
      return { title: "Admin", subtitle: "Platform administration.", icon: "🛠️" };
  }
}

export default function AccountRolesClient() {
  const router = useRouter();
  const { user } = useUser();
  const [roles, setRoles] = useState<AccountRole[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [switchError, setSwitchError] = useState("");
  const [switching, setSwitching] = useState<string | null>(null);

  const loadRoles = () => {
    setRoles(null);
    setLoadError("");
    fetch("/api/v1/account/roles")
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't load your roles.");
        setRoles(json?.data ?? []);
      })
      .catch((err) => {
        setRoles([]);
        setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load your roles. Please try again.");
      });
  };

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(loadRoles, 0);
    return () => clearTimeout(t);
  }, [user]);

  const switchTo = async (role: AccountRole, key: string) => {
    setSwitching(key);
    setSwitchError("");
    try {
      const body: Record<string, string> =
        role.type === "organizer-team" || role.type === "creator-team" ? { type: role.type, teamMemberId: role.teamMemberId } :
        role.type === "judge" ? { type: role.type, judgeId: role.judgeId } :
        { type: role.type };
      const res = await fetch("/api/v1/account/context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.data?.redirect) {
        router.push(json.data.redirect);
        return;
      }
      setSwitchError(json?.error?.message ?? "Couldn't switch to that role. Please try again.");
    } catch {
      setSwitchError("Couldn't reach the server to switch roles. Please try again.");
    } finally {
      setSwitching(null);
    }
  };

  if (!user) {
    return (
      <>
        <Navbar />
        <main className="account-page min-h-screen bg-white dark:bg-black flex items-center justify-center p-8">
          <div className="text-center space-y-4 max-w-sm">
            <h1 className="text-xl font-black text-slate-900 dark:text-white">Sign in to see your roles</h1>
            <Link href="/" className="inline-block px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all">
              Go Home
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="account-page min-h-screen bg-slate-50 dark:bg-black">
        <div className="max-w-2xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">Your Roles</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Switch between the different roles your account has access to.</p>
          </div>

          {switchError && (
            <p role="alert" className="text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-lg px-4 py-2.5">
              {switchError}
            </p>
          )}

          {!roles ? (
            <PanelSkeleton />
          ) : loadError ? (
            <div role="alert" className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/40 rounded-2xl p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-red-700 dark:text-red-300">{loadError}</p>
              <button type="button" onClick={loadRoles} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">Retry</button>
            </div>
          ) : (
            <div className="space-y-3">
              {roles.map((role) => {
                const key =
                  role.type === "organizer-team" || role.type === "creator-team" ? `team-${role.teamMemberId}` :
                  role.type === "judge" ? `judge-${role.judgeId}` :
                  role.type;
                const copy = roleCardCopy(role);
                return (
                  <div key={key} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-2xl shrink-0">{copy.icon}</span>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 dark:text-white truncate">{copy.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">{copy.subtitle}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => switchTo(role, key)}
                      disabled={switching === key}
                      className="shrink-0 px-4 py-2 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all disabled:opacity-60"
                    >
                      {switching === key ? "Switching…" : "Switch to this"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {!user.hasOrganizerAccount && (
            <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-5">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">Want to organize your own festival?</p>
              <p className="text-xs text-slate-400 mt-1 mb-3">Use the &ldquo;Organizer&rdquo; option from the sign-in menu in the navigation bar to set up your first festival.</p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
