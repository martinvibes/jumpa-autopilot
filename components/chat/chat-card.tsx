import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Rounded panel behind a structured agent reply — quote, receipt or chooser. */
export function ChatCard({
  className,
  padded = false,
  children,
}: {
  className?: string;
  /** Uniform padding, which is how the design lays out a plain list of rows. */
  padded?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex w-full flex-col gap-2.5 rounded-surface",
        padded ? "p-3" : "px-3 pt-4.5 pb-3",
        className ?? "bg-jumpa-neutral-95",
      )}
    >
      {children}
    </div>
  );
}

/** Card title with a status word, stat or pill opposite it. */
export function CardTitle({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 pl-2.5">
      <h3 className="min-w-0 truncate text-sm leading-5 font-medium text-jumpa-black">
        {title}
      </h3>
      {children ? <span className="shrink-0">{children}</span> : null}
    </div>
  );
}

const STATUS_TONE = {
  pending: "bg-jumpa-primary-525 text-jumpa-primary-50",
  done: "bg-jumpa-alt-500 text-jumpa-primary-900",
  failed: "bg-jumpa-danger-50 text-jumpa-danger",
} as const;

export interface CardStatus {
  label: string;
  tone?: keyof typeof STATUS_TONE;
}

/** Purple while waiting on the user, lime once settled, red when refused. */
export function CardStatusPill({ status }: { status: CardStatus }) {
  return (
    <span
      className={cn(
        "flex h-5.5 items-center rounded-xl px-2.5 text-[11px] leading-4 whitespace-nowrap",
        STATUS_TONE[status.tone ?? "pending"],
      )}
    >
      {status.label}
    </span>
  );
}

/** Figma draws this as a zero-height line, so the 1px is taken back below it. */
export function CardRule() {
  return <span aria-hidden="true" className="rule-dashed -mb-px h-px w-full" />;
}

/** Label on the left, value on the right, the way Jumpa's receipt rows read. */
export function CardRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 px-2.5 text-[13px] leading-5">
      <span className="shrink-0 text-jumpa-black/50">{label}</span>
      <span className="min-w-0 text-right font-medium text-jumpa-black wrap-anywhere">
        {children}
      </span>
    </div>
  );
}
