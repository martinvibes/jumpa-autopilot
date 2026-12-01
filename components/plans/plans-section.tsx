import { buildFeed, type FeedItem, feedParties } from "@/lib/activity-feed";
import type { PlanKind } from "@/lib/chat";
import { listPayees } from "@/lib/payees";
import { planView, readPlans } from "@/lib/plans";
import { readState } from "@/lib/state";
import { sortPlans } from "./plan-meta";
import { PlansList } from "./plans-list";

const RECENT_RUNS = 5;

/** Reads the plans and their runs on the server; the list handles the sheets. */
export async function PlansSection({
  capQor,
  limit,
  kind,
}: {
  /** The per-save cap the chain enforces now; absent while the agent is off. */
  capQor?: string;
  limit?: number;
  /** Only savings plans or only payment plans; both when absent. */
  kind?: PlanKind;
}) {
  const [all, { activity }, payees] = await Promise.all([
    readPlans().catch(() => []),
    readState(),
    listPayees().catch(() => []),
  ]);
  const plans = kind
    ? all.filter((plan) => (plan.kind ?? "save") === kind)
    : all;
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
      kind={kind}
      payees={payees.filter((payee) => payee.active)}
    />
  );
}
