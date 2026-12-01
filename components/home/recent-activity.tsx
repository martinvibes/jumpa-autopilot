import Link from "next/link";
import {
  ActivityCard,
  ActivityEmpty,
} from "@/components/activity/activity-list";
import { ActivityRow } from "@/components/activity/activity-row";
import type { ActivityEntry } from "@/lib/state";
import { HomeSection } from "./home-section";

/** The agent's last few actions, each with the chain's verdict. */
export function RecentActivity({ entries }: { entries: ActivityEntry[] }) {
  return (
    <HomeSection
      title="Agent Activity"
      className="gap-4"
      action={
        <Link prefetch href="/activity" className="tap active:scale-95">
          See All
        </Link>
      }
    >
      {entries.length ? (
        <ActivityCard>
          {entries.map((entry) => (
            <ActivityRow key={`${entry.at}-${entry.txHash}`} entry={entry} />
          ))}
        </ActivityCard>
      ) : (
        <ActivityEmpty>
          Ask the agent to save and every allowed or refused action lands here,
          with its proof on chain.
        </ActivityEmpty>
      )}
    </HomeSection>
  );
}
