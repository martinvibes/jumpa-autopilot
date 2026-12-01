import { Fragment, type ReactNode } from "react";

/** Jumpa's grey history card; rows inside are split by hairlines. */
export function ActivityCard({ children }: { children: ReactNode[] }) {
  return (
    <div className="flex flex-col gap-4 rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-5 py-5">
      {children.map((row, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: rows are positional and never reorder
        <Fragment key={index}>
          {index > 0 ? (
            <span className="-mb-px h-px w-full bg-jumpa-neutral-95" />
          ) : null}
          {row}
        </Fragment>
      ))}
    </div>
  );
}

/** Shown in place of the card before the agent has done anything. */
export function ActivityEmpty({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-6 py-8 text-center">
      <p className="text-sm leading-4.5 font-semibold text-jumpa-black">
        Nothing yet
      </p>
      <p className="text-xs leading-4.5 text-jumpa-neutral-450">{children}</p>
    </div>
  );
}
