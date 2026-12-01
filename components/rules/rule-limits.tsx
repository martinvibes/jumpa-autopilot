import { FactRow } from "@/components/ui/fact-row";
import { LocalTime } from "@/components/ui/local-time";
import {
  SettingCard,
  SettingRule,
  SettingSection,
} from "@/components/ui/setting-section";
import { shorten, timeLeft } from "@/lib/format";
import type { RuleStatus } from "@/lib/overview";
import { explorerAddress } from "@/lib/qorechain/network";

/** Every limit the chain holds the agent to, as the chain stores it. */
export function RuleLimits({
  rule,
  agent,
}: {
  rule: RuleStatus;
  agent: string;
}) {
  const call = rule.allowedCall;
  return (
    <SettingSection label="Enforced on chain">
      <SettingCard>
        <FactRow
          label="Per save"
          value={`${rule.perSaveCapQor ?? "—"} QOR`}
          note="Anything larger is refused"
        />
        <SettingRule />
        <FactRow
          label="Per day"
          value={`${rule.dailyCapQor ?? "—"} QOR`}
          note="Resets at 00:00 UTC"
        />
        <SettingRule />
        <FactRow
          label="Allowed call"
          value={call ? `${call.fn} on ${shorten(call.contract, 6, 4)}` : "Any"}
          href={call ? explorerAddress(call.contract) : undefined}
          note="Your savings vault, nothing else"
        />
        <SettingRule />
        <FactRow
          label="Asset"
          value={rule.assets.length ? `${rule.assets.join(", ")} only` : "—"}
        />
        <SettingRule />
        <FactRow
          label="Agent key"
          value={shorten(agent, 6, 4)}
          note="secp256k1, holds no funds"
        />
        {rule.expiresAt ? (
          <>
            <SettingRule />
            <FactRow
              label="Expires"
              value={<LocalTime at={rule.expiresAt} format="long" />}
              note={`in ${timeLeft(rule.expiresAt)}`}
            />
          </>
        ) : null}
      </SettingCard>
      <p className="px-1 text-2xs leading-3.5 text-jumpa-neutral-450">
        Today&apos;s total is counted from Autopilot&apos;s own log of allowed
        saves for the current UTC day, the window the chain&apos;s daily cap
        uses. The chain does not publish its running total.
      </p>
    </SettingSection>
  );
}
