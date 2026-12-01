import { ActionRow } from "@/components/chat/action-row";
import {
  CardRow,
  CardRule,
  CardStatusPill,
  CardTitle,
  ChatCard,
} from "@/components/chat/chat-card";
import type { LinkedRule, RuleProposal } from "@/lib/chat";
import { CardFooterLink } from "./explorer-link";
import { TxHash } from "./tx-hash";

/** The limits the agent asks for. Nothing reaches the chain until the saver signs. */
export function RuleCard({
  proposal,
  linked,
  payments,
  busy,
  closed,
  onSign,
  onCancel,
}: {
  proposal: RuleProposal;
  linked?: LinkedRule;
  /** The rule also lets the agent pay approved payees. */
  payments?: boolean;
  busy?: boolean;
  /** The saver turned this draft down. */
  closed?: boolean;
  onSign: () => void;
  onCancel: () => void;
}) {
  const status = linked
    ? { label: "Enforced on chain", tone: "done" as const }
    : closed
      ? { label: "Not signed", tone: "failed" as const }
      : {
          label: busy ? "Signing…" : "Needs your signature",
          tone: "pending" as const,
        };

  return (
    <div className="flex w-full flex-col gap-2">
      <ChatCard>
        <CardTitle title={payments ? "Autopilot rule" : "Savings rule"}>
          <CardStatusPill status={status} />
        </CardTitle>
        <CardRule />
        <CardRow label="Each save">{proposal.saveQor} QOR</CardRow>
        <CardRow label={payments ? "Most per transaction" : "Most per save"}>
          {proposal.perSaveCapQor} QOR
        </CardRow>
        <CardRow label="Most per day">{proposal.dailyCapQor} QOR</CardRow>
        <CardRow label="Can only call">
          {payments ? "vault.deposit(), autopay.pay()" : "vault.deposit()"}
        </CardRow>
        <CardRow label="Agent key expires">
          {linked
            ? new Date(linked.expiresAt).toLocaleDateString(undefined, {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : `in ${proposal.days} days`}
        </CardRow>
        {linked ? (
          <>
            <CardRule />
            <CardRow label="Signed with">ML-DSA-87 + secp256k1</CardRow>
            <CardRow label="Link tx">
              <TxHash hash={linked.linkTx} />
            </CardRow>
            {linked.explorer ? <CardFooterLink href={linked.explorer} /> : null}
          </>
        ) : null}
      </ChatCard>
      {linked || busy || closed ? null : (
        <ActionRow
          onConfirm={onSign}
          onCancel={onCancel}
          confirmLabel="Sign & link"
          fit
        />
      )}
    </div>
  );
}
