import type { Metadata } from "next";
import { SendView } from "@/components/wallet/send-view";
import { walletView } from "@/lib/wallet";

export const metadata: Metadata = { title: "Send" };

export default async function SendPage() {
  const wallet = await walletView();
  return (
    <SendView
      ownAddress={wallet.address}
      walletQor={wallet.walletQor}
      maxSendQor={wallet.maxSendQor}
      feeQor={wallet.sendFeeQor}
      recents={wallet.recents}
    />
  );
}
