import type { Metadata } from "next";
import {
  ActivityCard,
  ActivityEmpty,
} from "@/components/activity/activity-list";
import {
  ActivityRow,
  OwnerEventRow,
  SetupRow,
} from "@/components/activity/activity-row";
import { ActivitySummary } from "@/components/activity/activity-summary";
import { SettingSection } from "@/components/ui/setting-section";
import { TabScreen } from "@/components/ui/tab-screen";
import { activityOverview } from "@/lib/overview";
import { TAB_COPY } from "@/lib/routes";

export const metadata: Metadata = { title: "Activity" };

export default async function ActivityPage() {
  const { activity, events, setup } = await activityOverview();
  const allowed = activity.filter((entry) => entry.ok).length;
  return (
    <TabScreen {...TAB_COPY.activity}>
      <ActivitySummary allowed={allowed} refused={activity.length - allowed} />

      <SettingSection label="Agent">
        {activity.length ? (
          <ActivityCard>
            {activity.map((entry) => (
              <ActivityRow
                key={`${entry.at}-${entry.txHash}`}
                entry={entry}
                full
              />
            ))}
          </ActivityCard>
        ) : (
          <ActivityEmpty>
            Ask the agent to save and every allowed or refused action lands
            here, with its proof on chain.
          </ActivityEmpty>
        )}
      </SettingSection>

      {events.length ? (
        <SettingSection label="Your wallet">
          <ActivityCard>
            {events.map((event) => (
              <OwnerEventRow key={event.txHash} event={event} />
            ))}
          </ActivityCard>
        </SettingSection>
      ) : null}

      {setup.length ? (
        <SettingSection label="Setup on chain">
          <ActivityCard>
            {setup.map(({ label, txHash }) => (
              <SetupRow key={txHash} label={label} txHash={txHash} />
            ))}
          </ActivityCard>
        </SettingSection>
      ) : null}
    </TabScreen>
  );
}
