/** A grey pulse standing in for a block that waits on the chain. `className` sizes it. */
export function Skeleton({ className }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-surface bg-jumpa-neutral-95 ${className}`}
    />
  );
}

/** Stacked blocks for a tab root while its data loads. */
export function SkeletonStack({ heights }: { heights: string[] }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading"
      className="flex flex-col gap-6"
    >
      {heights.map((height, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list of placeholders
        <Skeleton key={index} className={height} />
      ))}
    </div>
  );
}
