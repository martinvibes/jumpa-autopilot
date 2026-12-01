"use client";

import { useState, useSyncExternalStore } from "react";
import type { FeedFilter, FeedItem } from "@/lib/activity-feed";
import { cn } from "@/lib/cn";
import { ActivityCard, ActivityEmpty } from "./activity-list";
import { ActivityRow } from "./activity-row";
import { ActivitySheet } from "./activity-sheet";

type Chip = "all" | FeedFilter;

const CHIPS: { id: Chip; label: string; empty: string }[] = [
  {
    id: "all",
    label: "All",
    empty:
      "Ask Autopilot to save and every move lands here, with the chain's verdict on it.",
  },
  {
    id: "saves",
    label: "Saves",
    empty: "Saves the agent makes and top-ups you sign show up here.",
  },
  {
    id: "payments",
    label: "Payments",
    empty: "Bills and people the agent pays for you show up here.",
  },
  {
    id: "refused",
    label: "Refused",
    empty: "When the chain says no to the agent, it shows up here with why.",
  },
  {
    id: "sent",
    label: "Sent",
    empty: "QOR you send to other wallets shows up here.",
  },
  {
    id: "received",
    label: "Received",
    empty: "QOR other wallets send you shows up here.",
  },
  {
    id: "rules",
    label: "Rule changes",
    empty: "Linking, changing or revoking the agent shows up here.",
  },
];

const CHIP =
  "tap flex h-8.25 shrink-0 items-center rounded-tab px-3 text-xs leading-4.5 font-medium tracking-jumpa-snug whitespace-nowrap text-jumpa-navy-850 active:scale-[0.98]";

const noop = () => () => {};
const DAY_MS = 86_400_000;

/** "2026-12-01" in the viewer's zone, or UTC on the server. */
function dayKey(time: number, local: boolean) {
  return new Date(time).toLocaleDateString("en-CA", {
    timeZone: local ? undefined : "UTC",
  });
}

function dayLabel(key: string, local: boolean) {
  const now = Date.now();
  if (key === dayKey(now, local)) return "Today";
  if (key === dayKey(now - DAY_MS, local)) return "Yesterday";
  return new Date(`${key}T12:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Dated rows by day, newest first; setup txs carry no time and close the list. */
function byDay(items: FeedItem[], local: boolean) {
  const groups: { label: string; items: FeedItem[] }[] = [];
  let last = "";
  for (const item of items) {
    const key = item.at ? dayKey(Date.parse(item.at), local) : "setup";
    if (key !== last) {
      groups.push({
        label: item.at ? dayLabel(key, local) : "Setup on chain",
        items: [],
      });
      last = key;
    }
    groups[groups.length - 1].items.push(item);
  }
  return groups;
}

/** Jumpa's history screen: filter chips, rows grouped by day, a receipt on tap. */
export function ActivityFeed({ items }: { items: FeedItem[] }) {
  const [chip, setChip] = useState<Chip>("all");
  const [open, setOpen] = useState<FeedItem | null>(null);
  // Days split at UTC midnight on the server, then at the viewer's own.
  const local = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  const shown =
    chip === "all"
      ? items
      : items.filter((item) => item.filters.includes(chip));
  const active = CHIPS.find((c) => c.id === chip) ?? CHIPS[0];

  return (
    <div className="flex flex-col gap-5">
      <div className="-mx-4.5 flex gap-2 overflow-x-auto px-4.5 [scrollbar-width:none]">
        {CHIPS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={chip === id}
            onClick={() => setChip(id)}
            className={cn(
              CHIP,
              chip === id ? "bg-jumpa-primary-50" : "bg-jumpa-neutral-55",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {shown.length ? (
        byDay(shown, local).map((group) => (
          <section key={group.label} className="flex flex-col gap-3">
            <h2 className="text-xs leading-4.5 font-medium tracking-jumpa-snug text-jumpa-navy-900">
              {group.label}
            </h2>
            <ActivityCard>
              {group.items.map((item) => (
                <ActivityRow
                  key={item.id}
                  item={item}
                  time="clock"
                  onSelect={setOpen}
                />
              ))}
            </ActivityCard>
          </section>
        ))
      ) : (
        <ActivityEmpty
          title={chip === "all" ? "No activity yet" : "Nothing here yet"}
          className="pt-10"
        >
          {active.empty}
        </ActivityEmpty>
      )}

      {open ? (
        <ActivitySheet item={open} onClose={() => setOpen(null)} />
      ) : null}
    </div>
  );
}
