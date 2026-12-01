import { ActionRow } from "@/components/chat/action-row";
import {
  CardRow,
  CardRule,
  CardStatusPill,
  CardTitle,
  ChatCard,
} from "@/components/chat/chat-card";
import { PAYEE_CATEGORY } from "@/components/payees/payee-meta";
import type { PayeeProposal, PayeeView } from "@/lib/chat";
import { shorten } from "@/lib/format";
import { TxHash } from "./tx-hash";

/** A payee the agent drafted. The agent can pay it only after the saver signs it into AutoPay. */
export function PayeeCard({
  proposal,
  added,
  busy,
  closed,
  onSign,
  onCancel,
}: {
  proposal: PayeeProposal;
  added?: PayeeView;
  busy?: boolean;
  /** The saver turned this draft down. */
  closed?: boolean;
  onSign: () => void;
  onCancel: () => void;
}) {
  const status = added
    ? { label: "Approved on chain", tone: "done" as const }
    : closed
      ? { label: "Not signed", tone: "failed" as const }
      : {
          label: busy ? "Signing…" : "Needs your signature",
          tone: "pending" as const,
        };

  return (
    <div className="flex w-full flex-col gap-2">
      <ChatCard>
        <CardTitle title={proposal.name}>
          <CardStatusPill status={status} />
        </CardTitle>
        <CardRule />
        <CardRow label="Type">
          {PAYEE_CATEGORY[proposal.category].label}
        </CardRow>
        <CardRow label="Most per payment">{proposal.maxQor} QOR</CardRow>
        <CardRow label="Address">
          {shorten(proposal.wallet, 8, 6)}
          {proposal.demo ? " · testnet stand-in" : ""}
        </CardRow>
        <CardRow label="Enforced by">AutoPay contract</CardRow>
        {added ? (
          <>
            <CardRule />
            <CardRow label="Payee id">#{added.id}</CardRow>
            <CardRow label="Signed with">ML-DSA-87 + secp256k1</CardRow>
            <CardRow label="Tx">
              <TxHash hash={added.addTx} />
            </CardRow>
          </>
        ) : null}
      </ChatCard>
      {added || busy || closed ? null : (
        <ActionRow
          onConfirm={onSign}
          onCancel={onCancel}
          confirmLabel="Sign & add"
          fit
        />
      )}
    </div>
  );
}
