import type { Metadata } from "next";
import { ActivityFeed } from "@/components/activity/activity-feed";
import { ActivitySummary } from "@/components/activity/activity-summary";
import { TabScreen } from "@/components/ui/tab-screen";
import { buildFeed, feedParties } from "@/lib/activity-feed";
import { activityOverview } from "@/lib/overview";
import { TAB_COPY } from "@/lib/routes";

export const metadata: Metadata = { title: "Activity" };

export default async function ActivityPage() {
  const [{ activity, events, setup }, parties] = await Promise.all([
    activityOverview(),
    feedParties(),
  ]);
  const items = buildFeed({ activity, events, setup, parties });
  const allowed = items.filter((item) => item.status === "Allowed").length;
  const refused = items.filter((item) => item.tone === "refused").length;
  return (
    <TabScreen {...TAB_COPY.activity}>
      <ActivitySummary allowed={allowed} refused={refused} />
      <ActivityFeed items={items} />
    </TabScreen>
  );
}
