import Image from "next/image";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/cn";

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

/** Jumpa's empty history art with a line on what will land here. */
export function ActivityEmpty({
  title = "No activity yet",
  children,
  className,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center text-center text-jumpa-ink-muted",
        className,
      )}
    >
      <Image
        src="/images/transactions/empty.svg"
        alt=""
        width={131}
        height={148}
        unoptimized
        className="h-28 w-25"
      />
      <p className="mt-5 text-xs leading-4 font-medium tracking-jumpa-snug text-jumpa-black">
        {title}
      </p>
      <p className="mt-1.5 max-w-64 text-2xs leading-3.5 tracking-jumpa-snug">
        {children}
      </p>
    </div>
  );
}
