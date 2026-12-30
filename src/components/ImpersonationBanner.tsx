"use client";

import { useState } from "react";
import { useUser } from "@/context/UserContext";
import { stopImpersonation } from "@/lib/impersonation-client";

export default function ImpersonationBanner() {
  const { user } = useUser();
  const [stopping, setStopping] = useState(false);

  if (!user?.impersonatedBy) return null;

  const stop = async () => {
    setStopping(true);
    const result = await stopImpersonation();
    if (result.ok) {
      window.location.href = "/admin";
    } else {
      setStopping(false);
    }
  };

  return (
    <div className="sticky top-0 z-[100] flex items-center justify-center gap-3 bg-[#e22635] px-4 py-2 text-center text-xs sm:text-sm font-bold text-white">
      <span>
        Impersonating <span className="underline">{user.name || user.email}</span> — actions you take are logged.
      </span>
      <button
        type="button"
        onClick={stop}
        disabled={stopping}
        className="shrink-0 rounded-md bg-white/15 px-3 py-1 font-black hover:bg-white/25 disabled:opacity-60 transition-all"
      >
        {stopping ? "Stopping…" : "Stop Impersonating"}
      </button>
    </div>
  );
}
