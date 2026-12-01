import type { ComponentType, SVGProps } from "react";
import { ArrowUpIcon } from "@/components/ui/icons/arrow-up";
import { LinkIcon } from "@/components/ui/icons/link";
import { LockIcon } from "@/components/ui/icons/lock";
import { MinusBoldIcon } from "@/components/ui/icons/minus-bold";
import { ShieldCheckIcon } from "@/components/ui/icons/shield-check";
import { LocalTime } from "@/components/ui/local-time";
import { cn } from "@/lib/cn";
import { explorerTx } from "@/lib/qorechain/network";
import type { ActivityEntry, OwnerEvent } from "@/lib/state";
import { refusalSummary } from "./refusal";

/** Row colours from Jumpa's history: green into the vault, rose refused, purple for the saver's own wallet. */
const TONE = {
  allowed: {
    disc: "bg-jumpa-success-50 text-jumpa-success-500",
    amount: "text-jumpa-success-500",
  },
  refused: {
    disc: "bg-jumpa-rose-50 text-jumpa-rose-500",
    amount: "text-jumpa-rose-500",
  },
  owner: {
    disc: "bg-jumpa-primary-50 text-jumpa-primary-600",
    amount: "text-jumpa-black",
  },
} as const;

type Tone = keyof typeof TONE;

/** The shared row body: tinted disc, what and when, then amount over status. Opens the receipt on the explorer. */
function Row({
  tone,
  Icon,
  iconClass = "size-3.5",
  title,
  detail,
  at,
  amount,
  status,
  txHash,
  footnote,
}: {
  tone: Tone;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  iconClass?: string;
  title: string;
  detail?: string;
  at?: string;
  amount?: string;
  status: string;
  txHash?: string;
  /** A line under the row, e.g. the chain's full refusal. */
  footnote?: string;
}) {
  const body = (
    <>
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-full",
          TONE[tone].disc,
        )}
      >
        <Icon className={iconClass} />
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-sm leading-4 font-semibold text-jumpa-black">
          {title}
        </span>
        <span className="truncate text-xs leading-3.5 font-medium text-jumpa-neutral-400">
          {at ? <LocalTime at={at} /> : null}
          {at && detail ? " · " : null}
          {detail}
        </span>
      </span>

      <span className="flex shrink-0 flex-col items-end gap-1 text-right">
        {amount ? (
          <span
            className={cn("text-sm leading-4 font-semibold", TONE[tone].amount)}
          >
            {amount}
          </span>
        ) : null}
        <span
          className={cn(
            "text-xs leading-3.5 font-medium",
            tone === "refused" ? "text-jumpa-danger" : "text-jumpa-neutral-775",
          )}
        >
          {status}
        </span>
      </span>
    </>
  );

  const line = <span className="flex items-center gap-3">{body}</span>;
  const content = footnote ? (
    <span className="flex flex-col gap-2">
      {line}
      {/* Indented past the disc so it reads as part of the row. */}
      <span className="ml-12 rounded-row bg-jumpa-rose-50 px-2.5 py-1.5 font-mono text-2xs leading-3.5 break-words text-jumpa-rose-500">
        {/* Clamped on an inner box so the padding never shows a cut line. */}
        <span title={footnote} className="line-clamp-2">
          {footnote}
        </span>
      </span>
    </span>
  ) : (
    line
  );
  if (!txHash) return <div>{content}</div>;
  return (
    <a
      href={explorerTx(txHash)}
      target="_blank"
      rel="noreferrer"
      aria-label={`${title}, ${status}. Open on the explorer`}
      className="block tap active:scale-[0.98]"
    >
      {content}
    </a>
  );
}

/** Scheduled saves tag their entries; older entries carry no trigger. */
type Entry = ActivityEntry & { trigger?: "chat" | "schedule" };

/** One agent action and the chain's verdict on it. `full` adds the chain's own words under a refusal. */
export function ActivityRow({
  entry,
  full = false,
}: {
  entry: Entry;
  full?: boolean;
}) {
  const amount = entry.amountQor ? `${entry.amountQor} QOR` : undefined;
  const verb = entry.action === "save" ? "Save" : "Withdraw";
  if (entry.ok) {
    return (
      <Row
        tone="allowed"
        Icon={ArrowUpIcon}
        iconClass="size-3.5 -scale-y-100"
        title="Saved to vault"
        detail={entry.trigger === "schedule" ? "on schedule" : "by the agent"}
        at={entry.at}
        amount={`+${amount ?? ""}`}
        status="Allowed"
        txHash={entry.txHash}
      />
    );
  }
  return (
    <Row
      tone="refused"
      Icon={MinusBoldIcon}
      iconClass="size-3"
      title={`${verb} attempt`}
      detail={refusalSummary(entry.reason)}
      at={entry.at}
      amount={amount}
      status="Refused"
      txHash={entry.txHash}
      footnote={full ? entry.reason : undefined}
    />
  );
}

const EVENT = {
  linked: { title: "Agent linked", Icon: LinkIcon, status: "Signed" },
  "rule-updated": {
    title: "Rule updated",
    Icon: ShieldCheckIcon,
    status: "Signed",
  },
  revoked: { title: "Agent revoked", Icon: LockIcon, status: "Signed" },
} as const;

/** Something the saver's own wallet signed. */
export function OwnerEventRow({ event }: { event: OwnerEvent }) {
  const { title, Icon, status } = EVENT[event.kind];
  return (
    <Row
      tone="owner"
      Icon={Icon}
      iconClass="size-4"
      title={title}
      detail="hybrid-signed"
      at={event.at}
      status={status}
      txHash={event.txHash}
    />
  );
}

/** A one-time setup transaction. */
export function SetupRow({ label, txHash }: { label: string; txHash: string }) {
  return (
    <Row
      tone="owner"
      Icon={ShieldCheckIcon}
      iconClass="size-4"
      title={label}
      detail="chain setup"
      status="Confirmed"
      txHash={txHash}
    />
  );
}
