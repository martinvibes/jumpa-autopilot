"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { HomeSection } from "@/components/home/home-section";
import { CalendarDaysIcon } from "@/components/ui/icons/calendar-days";
import { PlusIcon } from "@/components/ui/icons/plus";
import type { FeedItem } from "@/lib/activity-feed";
import type { PlanView } from "@/lib/chat";
import { NewPlanSheet } from "./new-plan-sheet";
import { PlanDetailSheet } from "./plan-detail-sheet";
import { PlanTile } from "./plan-tile";

const REFRESH_MS = 20_000;
/** Poll only while a save is about to land, so the figures move without a reload. */
const SOON_MS = 2 * 60_000;

/** The saver's plans with a New plan entry; tapping one opens its detail sheet. */
export function PlansList({
  plans,
  runs,
  capQor,
  limit,
}: {
  /** Already sorted. */
  plans: PlanView[];
  /** Each plan's latest saves as receipt rows, keyed by plan id. */
  runs: Record<string, FeedItem[]>;
  capQor?: string;
  /** Home shows a few and links to the rest. */
  limit?: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const linked = useSearchParams().get("plan") === "new";
  const [creating, setCreating] = useState(linked);
  // Closing a deep-linked sheet drops `?plan=new`, so a refresh doesn't reopen it.
  const closeCreate = () => {
    setCreating(false);
    if (linked) router.replace(pathname, { scroll: false });
  };
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = limit ? plans.slice(0, limit) : plans;
  const open = plans.find((plan) => plan.id === openId);

  const soon = plans.some(
    (plan) =>
      plan.status === "running" &&
      new Date(plan.nextAt).getTime() - Date.now() < SOON_MS,
  );
  useEffect(() => {
    if (!soon) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [soon, router]);

  return (
    <HomeSection
      title="Savings plans"
      className="gap-4"
      action={
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="tap flex items-center gap-1 text-jumpa-primary-600 active:scale-95"
        >
          <PlusIcon className="size-4" />
          New plan
        </button>
      }
    >
      {shown.length ? (
        <div className="flex flex-col gap-2.5">
          {shown.map((plan) => (
            <PlanTile
              key={plan.id}
              plan={plan}
              onOpen={() => setOpenId(plan.id)}
            />
          ))}
          {plans.length > shown.length ? (
            <Link
              prefetch
              href="/rules"
              className="tap self-center py-1 text-xs leading-4 font-semibold text-jumpa-primary-600 active:scale-95"
            >
              See all {plans.length} plans
            </Link>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="tap flex items-center gap-3 rounded-surface bg-jumpa-neutral-50 p-4 text-left inset-ring-1 inset-ring-jumpa-neutral-100 active:scale-[0.99]"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-panel bg-jumpa-primary-50 text-jumpa-primary-600">
            <CalendarDaysIcon className="size-5" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-sm leading-4 font-semibold text-jumpa-black">
              Start a savings plan
            </span>
            <span className="text-xs leading-4 text-jumpa-neutral-500">
              Rent, a holiday, a new phone: each saves on its own clock.
            </span>
          </span>
          <PlusIcon className="size-5 shrink-0 text-jumpa-primary-600" />
        </button>
      )}

      {creating ? (
        <NewPlanSheet
          capQor={capQor}
          onClose={closeCreate}
          onCreated={() => router.refresh()}
        />
      ) : null}
      {open ? (
        <PlanDetailSheet
          plan={open}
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
