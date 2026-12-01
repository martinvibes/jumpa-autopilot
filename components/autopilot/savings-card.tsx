import {
  CardRow,
  CardRule,
  CardStatusPill,
  CardTitle,
  ChatCard,
} from "@/components/chat/chat-card";
import type { SavingsSnapshot } from "@/lib/chat";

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
      <CardRow label="In the vault">{snapshot.savedQor} QOR</CardRow>
      <CardRow label="In your wallet">{snapshot.walletQor} QOR</CardRow>
      {rule ? (
        <>
          <CardRow label="Most per save">{rule.perSaveCapQor} QOR</CardRow>
          <CardRow label="Most per day">{rule.dailyCapQor} QOR</CardRow>
        </>
      ) : null}
      <CardRow label="Vault">
        <span className="font-mono text-[12px]">
          {snapshot.vault.slice(0, 8)}…{snapshot.vault.slice(-6)}
        </span>
      </CardRow>
    </ChatCard>
  );
}
