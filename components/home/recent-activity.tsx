import Link from "next/link";
import { ActivityEmpty } from "@/components/activity/activity-list";
import { ActivityRows } from "@/components/activity/activity-rows";
import { buildFeed, feedParties } from "@/lib/activity-feed";
import type { ActivityEntry } from "@/lib/state";
import { HomeSection } from "./home-section";

/** The last few moves, each opening its receipt. */
export async function RecentActivity({
  entries,
}: {
  entries: ActivityEntry[];
}) {
  const items = entries.length
    ? buildFeed({ activity: entries, parties: await feedParties() })
    : [];
  return (
    <HomeSection
      title="Recent Activity"
      className="gap-4"
      action={
        <Link prefetch href="/activity" className="tap active:scale-95">
          See All
        </Link>
      }
    >
      {items.length ? (
        <ActivityRows items={items} />
      ) : (
        <div className="rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-5 py-6">
          <ActivityEmpty>
            Ask Autopilot to save and every move lands here, with the chain's
            verdict on it.
          </ActivityEmpty>
        </div>
      )}
    </HomeSection>
  );
}
