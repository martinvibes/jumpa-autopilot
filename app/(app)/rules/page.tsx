import type { Metadata } from "next";
import { AutopilotStatus } from "@/components/rules/autopilot-status";
import { MandateCard } from "@/components/rules/mandate-card";
import { RuleActions } from "@/components/rules/rule-actions";
import { RuleLimits } from "@/components/rules/rule-limits";
import { ScheduleStatus } from "@/components/rules/schedule-status";
import { TabScreen } from "@/components/ui/tab-screen";
import { rulesOverview } from "@/lib/overview";
import { TAB_COPY } from "@/lib/routes";

export const metadata: Metadata = { title: "Rules" };

export default async function RulesPage() {
  const { rule, mandate, agent } = await rulesOverview();
  const on = rule.state === "on";
  return (
    <TabScreen {...TAB_COPY.rules}>
      <AutopilotStatus rule={rule} link={false} />
      <ScheduleStatus showEmpty />
      {on ? <RuleLimits rule={rule} agent={agent} /> : null}
      {mandate ? <MandateCard mandate={mandate} current={on} /> : null}
      <RuleActions state={rule.state} />
    </TabScreen>
  );
}
