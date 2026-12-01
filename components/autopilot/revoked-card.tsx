import {
  CardRow,
  CardRule,
  CardStatusPill,
  CardTitle,
  ChatCard,
} from "@/components/chat/chat-card";
import { CardFooterLink } from "./explorer-link";
import { TxHash } from "./tx-hash";

/** The kill switch fired: the saver's wallet removed the agent key on chain. */
export function RevokedCard({
  txHash,
  explorer,
}: {
  txHash: string;
  explorer: string;
}) {
  return (
    <ChatCard>
      <CardTitle title="Agent revoked">
        <CardStatusPill status={{ label: "Off on chain", tone: "failed" }} />
      </CardTitle>
      <CardRule />
      <CardRow label="Signed by">your wallet</CardRow>
      <CardRow label="Schedule">stopped</CardRow>
      <CardRow label="Tx">
        <TxHash hash={txHash} />
      </CardRow>
      <CardFooterLink href={explorer} />
    </ChatCard>
  );
}
