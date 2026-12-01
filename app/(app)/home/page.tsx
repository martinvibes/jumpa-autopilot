import type { Metadata } from "next";
import { Suspense } from "react";
import { BalancePanel } from "@/components/home/balance-panel";
import { HomeSkeleton } from "@/components/home/home-skeleton";
import { PromoBanner } from "@/components/home/promo-banner";
import { QuickActions } from "@/components/home/quick-actions";
import { RecentActivity } from "@/components/home/recent-activity";
import { WalletHeader } from "@/components/home/wallet-header";
import { AutopilotStatus } from "@/components/rules/autopilot-status";
import { ScheduleStatus } from "@/components/rules/schedule-status";
import { RiseIn } from "@/components/ui/rise-in";
import { shorten } from "@/lib/format";
import { homeOverview } from "@/lib/overview";
import { ownerAccount } from "@/lib/qorechain/keys";
import { explorerAddress } from "@/lib/qorechain/network";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const owner = await ownerAccount();
  return (
    <div className="flex flex-col px-4.5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-6">
      <WalletHeader name={shorten(owner.cosmos, 8, 5)} />
      <Suspense fallback={<HomeSkeleton />}>
        <HomeBody />
      </Suspense>
    </div>
  );
}

/** Everything that waits on the chain. */
async function HomeBody() {
  const { vault, walletQor, savedQor, rule, recent } = await homeOverview();
  return (
    <>
      <div className="mt-3.75">
        <BalancePanel
          savedQor={savedQor}
          walletQor={walletQor}
          vaultUrl={vault ? explorerAddress(vault) : undefined}
        />
      </div>
      <RiseIn index={0} className="mt-5.5">
        <AutopilotStatus rule={rule} />
      </RiseIn>
      <RiseIn index={0} className="mt-2.5">
        <ScheduleStatus />
      </RiseIn>
      <RiseIn index={1} className="mt-1.25">
        <PromoBanner />
      </RiseIn>
      <RiseIn index={2} className="mt-1.5">
        <QuickActions />
      </RiseIn>
      <RiseIn index={3} className="mt-5.25">
        <RecentActivity entries={recent} />
      </RiseIn>
    </>
  );
}
