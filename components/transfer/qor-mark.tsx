import { cn } from "@/lib/cn";

/** Lettered disc for QOR. TODO: swap for QoreChain's official mark once we have the file. */
export function QorMark({ size = "sm" }: { size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-jumpa-alt-400 font-bold text-jumpa-primary-950",
        size === "sm" ? "size-5 text-2xs" : "size-8 text-sm",
      )}
    >
      Q
    </span>
  );
}
