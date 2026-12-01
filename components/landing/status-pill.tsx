import { cn } from "@/lib/cn";

/** The chat cards' status tones, reused so the landing reads like the app. */
const TONE = {
  allowed: "bg-jumpa-alt-500 text-jumpa-primary-900",
  refused: "bg-jumpa-danger-50 text-jumpa-danger",
  signed: "bg-jumpa-primary-525 text-jumpa-primary-50",
  contract: "bg-jumpa-primary-50 text-jumpa-primary-600",
} as const;

export type PillTone = keyof typeof TONE;

/** Small rounded status label; size comes from `className`. */
export function StatusPill({
  tone,
  className,
  children,
}: {
  tone: PillTone;
  className?: string;
  children: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-full font-medium",
        TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
