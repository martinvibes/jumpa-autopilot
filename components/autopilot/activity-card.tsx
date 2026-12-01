import {
  CardRule,
  CardStatusPill,
  CardTitle,
  ChatCard,
} from "@/components/chat/chat-card";
import type { ActivityLog } from "@/lib/chat";
import { ExplorerLink } from "./explorer-link";

function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function headline(entry: ActivityLog) {
  const amount = entry.amountQor ? `${entry.amountQor} QOR` : "";
  if (entry.action === "save") {
    return entry.ok ? `Saved ${amount}` : `Save of ${amount} refused`;
  }
  return entry.ok ? `Withdrew ${amount}` : `Withdraw of ${amount} refused`;
}

/** The agent's latest attempts, each with what the chain decided. */
export function ActivityCard({ entries }: { entries: ActivityLog[] }) {
  const refused = entries.filter((entry) => !entry.ok).length;
  return (
    <ChatCard>
      <CardTitle title="Recent activity">
        <CardStatusPill
          status={{
            label: `${entries.length - refused} allowed · ${refused} refused`,
          }}
        />
      </CardTitle>
      <CardRule />
      <ul className="flex flex-col gap-3 px-2.5">
        {entries.map((entry) => (
          <li
            key={`${entry.at}-${entry.txHash}`}
            className="flex items-start gap-2.5"
          >
            <span
              aria-hidden="true"
              className={`mt-1.5 size-2 shrink-0 rounded-full ${entry.ok ? "bg-jumpa-alt-500" : "bg-jumpa-danger"}`}
            />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm leading-5 font-medium text-jumpa-black">
                {headline(entry)}
              </span>
              <span className="text-xs leading-4 text-jumpa-black/50">
                {entry.plan
                  ? `${entry.plan.name} · `
                  : entry.automation
                    ? `${entry.automation.name} · `
                    : entry.trigger === "schedule"
                      ? "Scheduled · "
                      : ""}
                {timeAgo(entry.at)}
                {entry.reason ? ` · ${entry.reason}` : ""}
              </span>
            </span>
            {entry.explorer ? (
              <span className="shrink-0 pt-0.5">
                <ExplorerLink href={entry.explorer} label="View" />
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </ChatCard>
  );
}
