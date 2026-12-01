import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PayView } from "@/components/payees/pay-view";
import { ruleStatus } from "@/lib/overview";
import { listPayees } from "@/lib/payees";
import { walletView } from "@/lib/wallet";

export const metadata: Metadata = { title: "Pay a bill" };

export default async function PayPage({
  searchParams,
}: {
  searchParams: Promise<{ payee?: string }>;
}) {
  const { payee: id } = await searchParams;
  const [payees, wallet, rule] = await Promise.all([
    listPayees(),
    walletView(),
    ruleStatus(),
  ]);
  const payee = payees.find((p) => p.id === Number(id) && p.active);
  if (!payee) redirect("/bills");
  return (
    <PayView
      payee={payee}
      walletQor={wallet.walletQor}
      capQor={rule.state === "on" ? rule.perSaveCapQor : undefined}
    />
  );
}
