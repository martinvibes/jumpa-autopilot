import type { Metadata } from "next";
import { PlansSection } from "@/components/plans/plans-section";
import { AutopilotStatus } from "@/components/rules/autopilot-status";
import { MandateCard } from "@/components/rules/mandate-card";
import { RuleActions } from "@/components/rules/rule-actions";
import { RuleLimits } from "@/components/rules/rule-limits";
import { RulePayees } from "@/components/rules/rule-payees";
import { TriggersSection } from "@/components/triggers/triggers-section";
import { TabScreen } from "@/components/ui/tab-screen";
import { rulesOverview } from "@/lib/overview";
import { listPayees } from "@/lib/payees";
import { TAB_COPY } from "@/lib/routes";

export const metadata: Metadata = { title: "Rules" };

export default async function RulesPage() {
  const [{ rule, mandate, agent }, payees] = await Promise.all([
    rulesOverview(),
    listPayees().catch(() => []),
  ]);
  const on = rule.state === "on";
  return (
    <TabScreen {...TAB_COPY.rules}>
      <AutopilotStatus rule={rule} link={false} />
      <PlansSection capQor={on ? rule.perSaveCapQor : undefined} />
      <TriggersSection capQor={on ? rule.perSaveCapQor : undefined} />
      {on ? <RuleLimits rule={rule} agent={agent} /> : null}
      {on ? (
        <RulePayees payees={payees.filter((payee) => payee.active)} />
      ) : null}
      {mandate ? <MandateCard mandate={mandate} current={on} /> : null}
      <RuleActions state={rule.state} />
    </TabScreen>
  );
}
