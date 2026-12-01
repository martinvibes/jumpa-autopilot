/** Grey blocks in the shape of Home while the chain answers. */
export function HomeSkeleton() {
  const block = "animate-pulse rounded-surface bg-jumpa-neutral-95";
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading"
      className="flex flex-col"
    >
      <div className={`mt-3.75 h-32 ${block}`} />
      <div className="mt-3.75 grid grid-cols-4 gap-2.25">
        {["a", "b", "c", "d"].map((key) => (
          <div
            key={key}
            className="h-11.5 animate-pulse rounded-pill bg-jumpa-neutral-95"
          />
        ))}
      </div>
      <div className={`mt-5.5 h-28 ${block}`} />
      <div className={`mt-5 h-26 ${block}`} />
      <div className={`mt-5 h-44 ${block}`} />
    </div>
  );
}
