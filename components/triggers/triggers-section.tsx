import { buildFeed, type FeedItem, feedParties } from "@/lib/activity-feed";
import { automationView, readAutomations } from "@/lib/automations";
import { ownerAccount } from "@/lib/qorechain/keys";
import { balanceUqor, formatQor } from "@/lib/qorechain/network";
import { readState } from "@/lib/state";
import { sortAutomations } from "./trigger-meta";
import { TriggersList } from "./triggers-list";

const RECENT_RUNS = 5;

/** The wallet now, for the floor's preview; a slow chain just leaves it out. */
async function walletQor(): Promise<string | undefined> {
  try {
    return formatQor(await balanceUqor((await ownerAccount()).cosmos));
  } catch {
    return undefined;
  }
}

/** Reads the smart triggers and their saves on the server; the list handles the sheets. */
export async function TriggersSection({ capQor }: { capQor?: string }) {
  const [list, { activity }, wallet] = await Promise.all([
    readAutomations().catch(() => []),
    readState(),
    walletQor(),
  ]);
  const saves = activity.filter((entry) => entry.automation);
  const parties = saves.length ? await feedParties() : null;
  const runs: Record<string, FeedItem[]> = {};
  if (parties)
    for (const a of list)
      runs[a.id] = buildFeed({
        activity: saves.filter((entry) => entry.automation?.id === a.id),
        parties,
      }).slice(0, RECENT_RUNS);

  return (
    <TriggersList
      automations={sortAutomations(list.map(automationView))}
      runs={runs}
      capQor={capQor}
      walletQor={wallet}
    />
  );
}
