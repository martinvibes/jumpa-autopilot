import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { VaultMoveView } from "@/components/wallet/vault-move-view";
import { walletView } from "@/lib/wallet";

export const metadata: Metadata = { title: "Top up savings" };

export default async function TopUpPage() {
  const wallet = await walletView();
  if (!wallet.vault) redirect("/home");
  return (
    <VaultMoveView
      kind="top-up"
      vault={wallet.vault}
      walletQor={wallet.walletQor}
      savedQor={wallet.savedQor}
      maxQor={wallet.maxTopUpQor}
      feeQor={wallet.vaultFeeQor}
    />
  );
}
