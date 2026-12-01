import { cn } from "@/lib/cn";

/** Allowed against refused: the chain's verdicts at a glance. */
export function ActivitySummary({
  allowed,
  refused,
}: {
  allowed: number;
  refused: number;
}) {
  const tiles = [
    { label: "Allowed", count: allowed, tone: "text-jumpa-success-500" },
    { label: "Refused by chain", count: refused, tone: "text-jumpa-rose-500" },
  ];
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {tiles.map(({ label, count, tone }) => (
        <div
          key={label}
          className="flex flex-col gap-1.5 rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-4.5 py-4"
        >
          <span className={cn("text-figure leading-7 font-semibold", tone)}>
            {count}
          </span>
          <span className="text-xs leading-4 font-medium text-jumpa-neutral-500">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}
