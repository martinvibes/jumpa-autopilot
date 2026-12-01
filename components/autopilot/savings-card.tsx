import {
  CardRow,
  CardRule,
  CardStatusPill,
  CardTitle,
  ChatCard,
} from "@/components/chat/chat-card";
import type { SavingsSnapshot } from "@/lib/chat";
import { CardFooterLink } from "./explorer-link";

/** Vault balance and the rule currently bounding the agent, read from chain. */
export function SavingsCard({ snapshot }: { snapshot: SavingsSnapshot }) {
  const { rule } = snapshot;
  return (
    <ChatCard>
      <CardTitle title="Your savings">
        <CardStatusPill
          status={
            rule
              ? { label: "Autopilot on", tone: "done" }
              : { label: "Autopilot off" }
          }
        />
      </CardTitle>
      <CardRule />
      <div className="flex items-baseline gap-1.5 px-2.5">
        <span className="text-figure leading-8 font-semibold text-jumpa-black tabular-nums">
          {snapshot.savedQor}
        </span>
        <span className="text-sm font-medium text-jumpa-black/50">
          QOR in your vault
        </span>
      </div>
      <CardRow label="In your wallet">{snapshot.walletQor} QOR</CardRow>
      {rule ? (
        <>
          <CardRow label="Most per save">{rule.perSaveCapQor} QOR</CardRow>
          <CardRow label="Most per day">{rule.dailyCapQor} QOR</CardRow>
        </>
      ) : null}
      <CardRow label="Vault">
        <span className="font-mono text-xs">
          {snapshot.vault.slice(0, 8)}…{snapshot.vault.slice(-6)}
        </span>
      </CardRow>
      {snapshot.vaultExplorer ? (
        <CardFooterLink href={snapshot.vaultExplorer} />
      ) : null}
    </ChatCard>
  );
}
