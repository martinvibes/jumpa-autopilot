import type { Metadata } from "next";
import { ReceiveView } from "@/components/wallet/receive-view";
import { ownerAccount } from "@/lib/qorechain/keys";

export const metadata: Metadata = { title: "Deposit QOR" };

export default async function ReceivePage() {
  const owner = await ownerAccount();
  return <ReceiveView address={owner.cosmos} evmAddress={owner.evm} />;
}
