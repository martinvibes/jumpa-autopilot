import { ActionRow } from "@/components/chat/action-row";
import {
  CardRow,
  CardRule,
  CardStatusPill,
  CardTitle,
  ChatCard,
} from "@/components/chat/chat-card";
import type { PlanProposal, PlanView } from "@/lib/chat";
import { TxHash } from "./tx-hash";

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

/** A savings or payment plan. It runs on its own only after the saver signs it. */
export function PlanCard({
  proposal,
  started,
  busy,
  closed,
  onSign,
  onCancel,
}: {
  proposal: PlanProposal;
  started?: PlanView;
  busy?: boolean;
  /** The saver turned this draft down. */
  closed?: boolean;
  onSign: () => void;
  onCancel: () => void;
}) {
  const status = started
    ? { label: "Running", tone: "done" as const }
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
        {proposal.kind === "pay" && proposal.payee ? (
          <>
            <CardRow label="Pay">{proposal.payee.name}</CardRow>
            <CardRow label="Each payment">{proposal.amountQor} QOR</CardRow>
          </>
        ) : (
          <CardRow label="Save">{proposal.amountQor} QOR</CardRow>
        )}
        <CardRow label="How often">{proposal.every}</CardRow>
        <CardRow label="Goal">
          {proposal.goalQor ? `${proposal.goalQor} QOR` : "No end date"}
        </CardRow>
        <CardRow label="Checked by">your on-chain rule</CardRow>
        {started ? (
          <>
            <CardRule />
            <CardRow label="Signed with">ML-DSA-87 + secp256k1</CardRow>
            <CardRow label="First run">{time(started.nextAt)}</CardRow>
            <CardRow label="Instruction">
              <TxHash hash={started.instructionHash} />
            </CardRow>
          </>
        ) : null}
      </ChatCard>
      {started || busy || closed ? null : (
        <ActionRow
          onConfirm={onSign}
          onCancel={onCancel}
          confirmLabel="Sign & start"
          fit
        />
      )}
    </div>
  );
}
