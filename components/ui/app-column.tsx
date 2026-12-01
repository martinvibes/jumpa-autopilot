"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { APP_COLUMN_ID } from "@/hooks/use-popover-boundary";
import { forceReleaseScrollLock } from "@/hooks/use-scroll-lock";
import { recordVisit } from "@/lib/nav-history";

/** The centred column every screen sits in; only this wrapper is a client component. */
export function AppColumn({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  // Frees a scroll lock a sheet left behind and tells back arrows there is a screen to return to.
  useEffect(() => {
    recordVisit(pathname);
    forceReleaseScrollLock();
  }, [pathname]);

  return (
    <div
      id={APP_COLUMN_ID}
      className="mx-auto min-h-dvh w-full max-w-app bg-jumpa-white"
    >
      {children}
    </div>
  );
}
