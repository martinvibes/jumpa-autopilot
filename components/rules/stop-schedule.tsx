"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Stops the recurring save at once; no signature needed to take power away. */
export function StopSchedule() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const stop = async () => {
    setBusy(true);
    try {
      await fetch("/api/schedule", { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={stop}
      disabled={busy}
      className="tap shrink-0 rounded-pill bg-jumpa-danger-50 px-3 py-1.5 text-xs leading-4 font-semibold text-jumpa-danger active:scale-95 disabled:opacity-60"
    >
      {busy ? "Stopping…" : "Stop"}
    </button>
  );
}
