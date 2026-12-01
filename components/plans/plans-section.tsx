import { buildFeed, type FeedItem, feedParties } from "@/lib/activity-feed";
import { planView, readPlans } from "@/lib/plans";
import { readState } from "@/lib/state";
import { sortPlans } from "./plan-meta";
import { PlansList } from "./plans-list";

const RECENT_RUNS = 5;

/** Reads the plans and their saves on the server; the list handles the sheets. */
export async function PlansSection({
  capQor,
  limit,
}: {
  /** The per-save cap the chain enforces now; absent while the agent is off. */
  capQor?: string;
  limit?: number;
}) {
  const [plans, { activity }] = await Promise.all([
    readPlans().catch(() => []),
    readState(),
  ]);
  const saves = activity.filter((entry) => entry.plan);
  const parties = saves.length ? await feedParties() : null;
  const runs: Record<string, FeedItem[]> = {};
  if (parties)
    for (const plan of plans)
      runs[plan.id] = buildFeed({
        activity: saves.filter((entry) => entry.plan?.id === plan.id),
        parties,
      }).slice(0, RECENT_RUNS);

  return (
    <PlansList
      plans={sortPlans(plans.map(planView))}
      runs={runs}
      capQor={capQor}
      limit={limit}
    />
  );
}
