"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { APP_COLUMN_ID } from "@/hooks/use-popover-boundary";
import { forceReleaseScrollLock } from "@/hooks/use-scroll-lock";

/** The centred column every screen sits in; only this wrapper is a client component. */
export function AppColumn({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  // A sheet left open by a navigation must not keep the next screen locked.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the path change is the trigger
  useEffect(() => {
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
