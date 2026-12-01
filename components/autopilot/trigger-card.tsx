import { ActionRow } from "@/components/chat/action-row";
import {
  CardRow,
  CardRule,
  CardStatusPill,
  CardTitle,
  ChatCard,
} from "@/components/chat/chat-card";
import { brief, template } from "@/components/triggers/trigger-meta";
import type { AutomationProposal, AutomationView } from "@/lib/chat";
import { TxHash } from "./tx-hash";

/** A smart trigger. It acts on its own only after the saver signs it. */
export function TriggerCard({
  proposal,
  started,
  busy,
  closed,
  onSign,
  onCancel,
}: {
  proposal: AutomationProposal;
  started?: AutomationView;
  busy?: boolean;
  /** The saver turned this draft down. */
  closed?: boolean;
  onSign: () => void;
  onCancel: () => void;
}) {
  const status = started
    ? { label: "On", tone: "done" as const }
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
        <CardRow label="Watches">{template(proposal.kind).watches}</CardRow>
        <CardRow label="Does">{brief(proposal)}</CardRow>
        <CardRow label="Checked by">
          {proposal.kind === "safety"
            ? "your signed trigger"
            : "your on-chain rule"}
        </CardRow>
        {started ? (
          <>
            <CardRule />
            <CardRow label="Signed with">ML-DSA-87 + secp256k1</CardRow>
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
