import type { Metadata } from "next";
import { AutopayPanel } from "@/components/payees/autopay-panel";
import { PayeesList } from "@/components/payees/payees-list";
import { PlansSection } from "@/components/plans/plans-section";
import { ScreenHeader } from "@/components/ui/screen-header";
import { ruleStatus } from "@/lib/overview";
import { listPayees } from "@/lib/payees";
import { explorerAddress } from "@/lib/qorechain/network";
import { readState } from "@/lib/state";

export const metadata: Metadata = { title: "Bills & payees" };

export default async function BillsPage() {
  const [payees, rule, { autopay }] = await Promise.all([
    listPayees().catch(() => []),
    ruleStatus(),
    readState(),
  ]);
  const capQor = rule.state === "on" ? rule.perSaveCapQor : undefined;
  const active = payees.filter((payee) => payee.active);
  const explorers = Object.fromEntries(
    active.map((payee) => [payee.id, explorerAddress(payee.wallet)]),
  );

  return (
    <div className="flex flex-col gap-6 px-4.5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
      <ScreenHeader back="/home" title="Bills & payees" />
      <AutopayPanel
        on={rule.state === "on"}
        capQor={capQor}
        contract={autopay}
        explorer={autopay ? explorerAddress(autopay) : undefined}
      />
      <PayeesList payees={active} capQor={capQor} explorers={explorers} />
      <PlansSection kind="pay" capQor={capQor} />
      {active.some((payee) => payee.demo) ? (
        <p className="text-center text-2xs leading-3.5 text-jumpa-neutral-450">
          Payees marked testnet stand-in use addresses the demo holds, so every
          payment can be checked on the explorer.
        </p>
      ) : null}
    </div>
  );
}
