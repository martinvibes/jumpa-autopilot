"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { HomeSection } from "@/components/home/home-section";
import { MoneyInsertIcon } from "@/components/ui/icons/money-insert";
import { PlusIcon } from "@/components/ui/icons/plus";
import type { FeedItem } from "@/lib/activity-feed";
import type { AutomationKind, AutomationView } from "@/lib/chat";
import { NewTriggerSheet } from "./new-trigger-sheet";
import { TriggerDetailSheet } from "./trigger-detail-sheet";
import { isOpen } from "./trigger-meta";
import { TriggerTile } from "./trigger-tile";

const REFRESH_MS = 20_000;

/** The saver's smart triggers with a New trigger entry; tapping one opens its detail sheet. */
export function TriggersList({
  automations,
  runs,
  capQor,
  walletQor,
}: {
  /** Already sorted. */
  automations: AutomationView[];
  /** Each trigger's latest saves as receipt rows, keyed by id. */
  runs: Record<string, FeedItem[]>;
  capQor?: string;
  walletQor?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const linked = useSearchParams().get("trigger") === "new";
  const [creating, setCreating] = useState(linked);
  // Closing a deep-linked sheet drops `?trigger=new`, so a refresh doesn't reopen it.
  const closeCreate = () => {
    setCreating(false);
    if (linked) router.replace(pathname, { scroll: false });
  };
  const [openId, setOpenId] = useState<string | null>(null);
  const open = automations.find((a) => a.id === openId);

  const taken: Partial<Record<AutomationKind, string>> = {};
  for (const a of automations) if (isOpen(a)) taken[a.kind] ??= a.id;

  // Triggers act on events, so a running one can land a save at any moment.
  const watching = automations.some((a) => a.status === "running");
  useEffect(() => {
    if (!watching) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [watching, router]);

  return (
    <HomeSection
      title="Smart triggers"
      className="gap-4"
      action={
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="tap flex items-center gap-1 text-jumpa-primary-600 active:scale-95"
        >
          <PlusIcon className="size-4" />
          New trigger
        </button>
      }
    >
      {automations.length ? (
        <div className="flex flex-col gap-2.5">
          {automations.map((a) => (
            <TriggerTile
              key={a.id}
              automation={a}
              onOpen={() => setOpenId(a.id)}
            />
          ))}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="tap flex items-center gap-3 rounded-surface bg-jumpa-neutral-50 p-4 text-left inset-ring-1 inset-ring-jumpa-neutral-100 active:scale-[0.99]"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-panel bg-jumpa-primary-50 text-jumpa-primary-600">
            <MoneyInsertIcon className="size-5" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-sm leading-4 font-semibold text-jumpa-black">
              Add a smart trigger
            </span>
            <span className="text-xs leading-4 text-jumpa-neutral-500">
              Save when money lands, keep a floor, or pause plans when funds run
              low.
            </span>
          </span>
          <PlusIcon className="size-5 shrink-0 text-jumpa-primary-600" />
        </button>
      )}

      {creating ? (
        <NewTriggerSheet
          capQor={capQor}
          walletQor={walletQor}
          taken={taken}
          onClose={closeCreate}
          onCreated={() => router.refresh()}
          onOpenExisting={(id) => {
            closeCreate();
            setOpenId(id);
          }}
        />
      ) : null}
      {open ? (
        <TriggerDetailSheet
          automation={open}
          runs={runs[open.id] ?? []}
          onClose={() => setOpenId(null)}
          onChanged={(next) => {
            if (!next) setOpenId(null);
            router.refresh();
          }}
        />
      ) : null}
    </HomeSection>
  );
}
