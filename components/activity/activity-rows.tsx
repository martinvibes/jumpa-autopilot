"use client";

import { useState } from "react";
import type { FeedItem } from "@/lib/activity-feed";
import { ActivityCard } from "./activity-list";
import { ActivityRow } from "./activity-row";
import { ActivitySheet } from "./activity-sheet";

/** A short run of rows in the grey card; each opens its receipt. */
export function ActivityRows({ items }: { items: FeedItem[] }) {
  const [open, setOpen] = useState<FeedItem | null>(null);
  return (
    <>
      <ActivityCard>
        {items.map((item) => (
          <ActivityRow key={item.id} item={item} onSelect={setOpen} />
        ))}
      </ActivityCard>
      {open ? (
        <ActivitySheet item={open} onClose={() => setOpen(null)} />
      ) : null}
    </>
  );
}
