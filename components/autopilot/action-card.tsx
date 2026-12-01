import {
  CardRow,
  CardRule,
  CardStatusPill,
  CardTitle,
  ChatCard,
} from "@/components/chat/chat-card";
import type { ActionResult } from "@/lib/chat";
import { CardFooterLink } from "./explorer-link";
import { TxHash } from "./tx-hash";

const TITLE: Record<ActionResult["action"], string> = {
  save: "Save to vault",
  withdraw: "Withdraw from vault",
  "top-up": "Top up vault",
  "cash-out": "Cash out to wallet",
  send: "Send",
  receive: "Receive",
  pay: "Pay a payee",
};

/** One agent attempt and the chain's verdict on it. */
export function ActionCard({ result }: { result: ActionResult }) {
  return (
    <ChatCard>
      <CardTitle title={TITLE[result.action]}>
        <CardStatusPill
          status={
            result.ok
              ? { label: "Allowed by chain", tone: "done" }
              : { label: "Refused by chain", tone: "failed" }
          }
        />
      </CardTitle>
      <CardRule />
      {result.action === "pay" && result.counterparty ? (
        <CardRow label="To">{result.counterparty}</CardRow>
      ) : null}
      {result.amountQor ? (
        <CardRow label="Amount">{result.amountQor} QOR</CardRow>
      ) : null}
      {result.reason ? <CardRow label="Why">{result.reason}</CardRow> : null}
      {result.txHash ? (
        <CardRow label="Tx">
          <TxHash hash={result.txHash} />
        </CardRow>
      ) : null}
      {result.explorer ? <CardFooterLink href={result.explorer} /> : null}
    </ChatCard>
  );
}
