"use client";

import Image from "next/image";
import Link from "next/link";
import { DetailList } from "@/components/ui/detail-list";
import { ArrowUpRightIcon } from "@/components/ui/icons/arrow-up-right";
import { LocalTime } from "@/components/ui/local-time";
import { SheetPortal } from "@/components/ui/sheet-portal";
import type { FeedItem, FeedTone } from "@/lib/activity-feed";
import { cn } from "@/lib/cn";
import { chatWith } from "@/lib/routes";

const RING = "col-start-1 row-start-1";

const PILL: Record<FeedTone, string> = {
  in: "bg-jumpa-success-50 text-jumpa-success-700",
  out: "bg-jumpa-success-50 text-jumpa-success-700",
  refused: "bg-jumpa-rose-50 text-jumpa-rose-500",
  failed: "bg-jumpa-rose-50 text-jumpa-rose-500",
  owner: "bg-jumpa-primary-50 text-jumpa-primary-600",
};

const ACTION =
  "flex h-10.75 items-center justify-center gap-2 rounded-panel border border-jumpa-primary-50 text-xs leading-3.5 font-medium tracking-jumpa tap active:scale-[0.98]";

/** Jumpa's medallion for a settled move, its rings and cross for a refused one. */
function HeroArt({ flagged }: { flagged: boolean }) {
  if (flagged) {
    return (
      <div className="grid place-items-center">
        <Image
          src="/images/receipt/failed-ring-1.svg"
          alt=""
          width={114}
          height={114}
          className={RING}
        />
        <Image
          src="/images/receipt/failed-ring-2.svg"
          alt=""
          width={84}
          height={84}
          className={RING}
        />
        <Image
          src="/images/receipt/failed-ring-3.svg"
          alt=""
          width={55}
          height={55}
          className={RING}
        />
        <Image
          src="/images/receipt/failed-x.svg"
          alt=""
          width={16}
          height={16}
          className={RING}
        />
      </div>
    );
  }
  return (
    <div className="relative h-28.5 w-35.5">
      <Image
        src="/images/receipt/medallion.svg"
        alt=""
        width={114}
        height={114}
        className="absolute top-0 left-3.75"
      />
      <Image
        src="/images/receipt/dot-green.svg"
        alt=""
        width={7}
        height={7}
        className="absolute top-8.75 left-32.75"
      />
      <Image
        src="/images/receipt/dot-purple.svg"
        alt=""
        width={7}
        height={7}
        className="absolute top-14.75 left-0"
      />
    </div>
  );
}

/** One entry as a Jumpa receipt: outcome, the chain's reason when it said no, the ticket band, then actions. */
export function ActivitySheet({
  item,
  onClose,
}: {
  item: FeedItem;
  onClose: () => void;
}) {
  const flagged = item.tone === "refused" || item.tone === "failed";
  return (
    <SheetPortal onClose={onClose}>
      <div className="flex flex-col items-center pt-2 text-center">
        <HeroArt flagged={flagged} />
        <p className="mt-5 max-w-full truncate text-3xl leading-8 font-semibold tracking-tight text-jumpa-black">
          {item.amount ?? item.title}
        </p>
        <p className="mt-2 text-sm leading-5 font-medium text-jumpa-grey-500">
          {item.outcome}
        </p>
        <span
          className={cn(
            "mt-3 rounded-pill px-2.5 py-1 text-2xs leading-3 font-semibold",
            PILL[item.tone],
          )}
        >
          {item.status}
        </span>
      </div>

      {item.refusal ? (
        <div className="mt-5 flex flex-col gap-1.5 rounded-surface bg-jumpa-rose-50 px-4 py-3.5">
          <p className="text-xs leading-4 font-semibold text-jumpa-rose-500">
            {item.tone === "refused"
              ? "Why the chain said no"
              : "What went wrong"}
          </p>
          <p className="text-sm leading-5 font-medium text-jumpa-black">
            {item.refusal.plain}
          </p>
          {item.refusal.raw ? (
            <p className="font-mono text-2xs leading-3.5 break-words text-jumpa-rose-500">
              {item.refusal.raw}
            </p>
          ) : null}
        </div>
      ) : null}

      <section className="mt-5 -mx-4.5 border-x-0 border-t-10 border-b-9 border-solid px-4.5 pb-5.75 [border-image:url(/images/receipt/band.svg)_10_0_9_fill]">
        <div className="mt-3.25 flex h-8.25 items-center justify-between gap-3 rounded-row border border-jumpa-surface-faq bg-jumpa-white pr-4.25 pl-4.5">
          <span className="truncate text-2xs leading-5.5 tracking-jumpa-snug text-jumpa-black">
            {item.title}
          </span>
          <span className="shrink-0 text-2xs leading-4.5 tracking-jumpa-snug text-jumpa-black">
            {item.at ? <LocalTime at={item.at} /> : item.subtitle}
          </span>
        </div>
        <div className="mt-1.75">
          <DetailList lines={item.details} />
        </div>
      </section>

      <div
        className={cn(
          "mt-4.25 grid gap-3",
          item.ask && item.explorer ? "grid-cols-2" : "grid-cols-1",
        )}
      >
        {item.ask ? (
          <Link
            prefetch={false}
            href={chatWith(item.ask)}
            className={cn(ACTION, "bg-jumpa-primary-600 text-jumpa-white")}
          >
            Ask Autopilot why
          </Link>
        ) : null}
        {item.explorer ? (
          <a
            href={item.explorer}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(ACTION, "text-jumpa-black")}
          >
            View on explorer
            <ArrowUpRightIcon className="size-4" />
          </a>
        ) : null}
      </div>
    </SheetPortal>
  );
}
