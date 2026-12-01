import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { VaultMoveView } from "@/components/wallet/vault-move-view";
import { walletView } from "@/lib/wallet";

export const metadata: Metadata = { title: "Cash out" };

export default async function CashOutPage() {
  const wallet = await walletView();
  if (!wallet.vault) redirect("/home");
  return (
    <VaultMoveView
      kind="cash-out"
      vault={wallet.vault}
      walletQor={wallet.walletQor}
      savedQor={wallet.savedQor}
      maxQor={wallet.savedQor ?? "0"}
      feeQor={wallet.vaultFeeQor}
    />
  );
}
