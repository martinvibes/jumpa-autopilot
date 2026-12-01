"use client";

import { useState } from "react";
import { ActivitySheet } from "@/components/activity/activity-sheet";
import { NotificationCard } from "@/components/notifications/notification-card";
import { NotificationDetail } from "@/components/notifications/notification-detail";
import { NotificationsEmpty } from "@/components/notifications/notifications-empty";
import { ScreenHeader } from "@/components/ui/screen-header";
import { cn } from "@/lib/cn";
import type { Notification, NotificationTab } from "@/lib/notifications";

const TABS: { id: NotificationTab; label: string }[] = [
  { id: "transactions", label: "Transactions" },
  { id: "activities", label: "Activities" },
];

const CHIP =
  "tap rounded-pill px-5.5 py-2.5 text-2xs leading-3.5 font-medium text-jumpa-black transition-all active:scale-95";

/** Sends the read marks; the screen has already updated, so a failure only costs a dot. */
function sendRead(ids: string[]) {
  fetch("/api/notifications", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ids }),
  }).catch((err) => console.warn("[notifications] mark read:", err));
}

/** Transactions and Activities tabs; opening a card reads it, Read All reads the tab. */
export function NotificationList({
  initialItems,
}: {
  initialItems: Notification[];
}) {
  const [tab, setTab] = useState<NotificationTab>("transactions");
  const [items, setItems] = useState(initialItems);
  const [openId, setOpenId] = useState<string | null>(null);
  const [receiptId, setReceiptId] = useState<string | null>(null);

  const markRead = (ids: string[]) => {
    if (!ids.length) return;
    const marked = new Set(ids);
    setItems((prev) =>
      prev.map((item) =>
        marked.has(item.id) ? { ...item, read: true } : item,
      ),
    );
    sendRead(ids);
  };

  const shown = items.filter((item) => item.tab === tab);
  const unread = shown.filter((item) => !item.read);
  const opened = items.find((item) => item.id === openId);
  const receipt = items.find((item) => item.id === receiptId)?.receipt;

  const open = (item: Notification) => {
    setOpenId(item.id);
    if (!item.read) markRead([item.id]);
  };

  return (
    <div className="flex min-h-dvh flex-col px-4.5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
      <ScreenHeader
        back="/home"
        title="Notifications"
        round
        action={
          unread.length ? (
            <button
              type="button"
              onClick={() => markRead(unread.map((item) => item.id))}
              className="tap rounded-pill border border-jumpa-neutral-100 bg-jumpa-neutral-50 px-3 py-1.5 text-2xs leading-3.5 font-medium text-jumpa-black transition-all active:scale-95"
            >
              Read All
            </button>
          ) : null
        }
      />

      <div
        role="tablist"
        aria-label="Notification categories"
        className="mt-5 flex items-center gap-2"
      >
        {TABS.map(({ id, label }) => {
          const count = items.filter((item) => item.tab === id).length;
          return (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={id === tab}
              onClick={() => setTab(id)}
              className={cn(
                CHIP,
                id === tab
                  ? "bg-jumpa-primary-50 font-semibold text-jumpa-primary-900 shadow-xs"
                  : "border border-jumpa-neutral-95 bg-jumpa-neutral-50 text-jumpa-neutral-600",
              )}
            >
              {count > 0 ? `${label} (${count})` : label}
            </button>
          );
        })}
      </div>

      {shown.length ? (
        <ul className="mt-4 flex flex-col gap-2.5">
          {shown.map((item) => (
            <li key={item.id}>
              <NotificationCard item={item} onOpen={() => open(item)} />
            </li>
          ))}
        </ul>
      ) : (
        <NotificationsEmpty />
      )}

      {opened ? (
        <NotificationDetail
          item={opened}
          onClose={() => setOpenId(null)}
          onReceipt={() => {
            setOpenId(null);
            setReceiptId(opened.id);
          }}
        />
      ) : null}
      {receipt ? (
        <ActivitySheet item={receipt} onClose={() => setReceiptId(null)} />
      ) : null}
    </div>
  );
}
