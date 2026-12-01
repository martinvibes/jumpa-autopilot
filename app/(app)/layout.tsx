import type { Metadata } from "next";
import { BottomNav } from "@/components/home/bottom-nav";
import { AppColumn } from "@/components/ui/app-column";

// Every screen reads live chain state, so nothing here is prerendered.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** The signed-in column: every app screen, with the tab bar on the tab roots. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppColumn>
      {children}
      <BottomNav />
    </AppColumn>
  );
}
