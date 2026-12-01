import type { ComponentType, SVGProps } from "react";
import { ArrowUpIcon } from "@/components/ui/icons/arrow-up";
import { LinkIcon } from "@/components/ui/icons/link";
import { LockIcon } from "@/components/ui/icons/lock";
import { MoneyInsertIcon } from "@/components/ui/icons/money-insert";
import { MoneyWithdrawalIcon } from "@/components/ui/icons/money-withdrawal";
import { PiggyBankIcon } from "@/components/ui/icons/piggy-bank";
import { ReceiptAltIcon } from "@/components/ui/icons/receipt-alt";
import { ShieldCheckIcon } from "@/components/ui/icons/shield-check";
import { SlidersIcon } from "@/components/ui/icons/sliders";
import { UsersIcon } from "@/components/ui/icons/users";
import { LocalTime } from "@/components/ui/local-time";
import type { FeedItem, FeedKind, FeedTone } from "@/lib/activity-feed";
import { cn } from "@/lib/cn";

/** One glyph per kind; `spin` carries the rotation it is drawn at. */
const GLYPH: Record<
  FeedKind,
  { Icon: ComponentType<SVGProps<SVGSVGElement>>; spin?: string }
> = {
  save: { Icon: PiggyBankIcon },
  withdraw: { Icon: MoneyWithdrawalIcon },
  "top-up": { Icon: MoneyInsertIcon },
  "cash-out": { Icon: MoneyWithdrawalIcon },
  send: { Icon: ArrowUpIcon },
  receive: { Icon: ArrowUpIcon, spin: "-scale-y-100" },
  linked: { Icon: LinkIcon },
  "rule-updated": { Icon: SlidersIcon },
  revoked: { Icon: LockIcon },
  pay: { Icon: ReceiptAltIcon },
  "payee-added": { Icon: UsersIcon },
  "payee-updated": { Icon: SlidersIcon },
  "payee-removed": { Icon: UsersIcon },
  setup: { Icon: ShieldCheckIcon },
};

/** Jumpa's amount colours: green in, rose out or refused, black for a signed change. */
export const AMOUNT: Record<FeedTone, string> = {
  in: "text-jumpa-success-500",
  out: "text-jumpa-rose-500",
  refused: "text-jumpa-rose-500",
  failed: "text-jumpa-rose-500",
  owner: "text-jumpa-black",
};

/** Jumpa's home history row: white disc, what and when, amount over status. Tapping opens the receipt. */
export function ActivityRow({
  item,
  time = "short",
  onSelect,
}: {
  item: FeedItem;
  /** `clock` under a day heading, `short` where rows carry their own date. */
  time?: "clock" | "short";
  onSelect: (item: FeedItem) => void;
}) {
  const { Icon, spin } = GLYPH[item.kind];
  const flagged = item.tone === "refused" || item.tone === "failed";
  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      aria-label={`${item.title}, ${item.status}. Open the receipt`}
      className="flex w-full items-center gap-1.5 text-left tap active:scale-[0.98]"
    >
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-jumpa-white">
          <Icon className={cn("size-6 text-jumpa-black", spin)} />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-sm leading-4 font-semibold text-jumpa-black">
            {item.title}
          </span>
          <span className="truncate text-xs leading-3.5 font-medium text-jumpa-neutral-700">
            {item.at ? <LocalTime at={item.at} format={time} /> : null}
            {item.at ? " · " : null}
            {item.subtitle}
          </span>
        </span>
      </span>

      <span className="flex shrink-0 flex-col items-end gap-0.5 text-right">
        {item.amount ? (
          <span
            className={cn("text-sm leading-4 font-semibold", AMOUNT[item.tone])}
          >
            {item.amount}
          </span>
        ) : null}
        <span
          className={cn(
            "text-xs leading-3.5 font-medium",
            flagged ? "text-jumpa-danger" : "text-jumpa-neutral-775",
          )}
        >
          {item.status}
        </span>
      </span>
    </button>
  );
}
