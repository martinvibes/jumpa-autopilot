import type { ReactNode } from "react";
import { ArrowUpRightIcon } from "@/components/ui/icons/arrow-up-right";

/** One label and its value on a grouped card. `href` opens the value in a new tab. */
export function FactRow({
  label,
  value,
  note,
  href,
  action,
}: {
  label: string;
  value: ReactNode;
  /** Small grey line under the value. */
  note?: ReactNode;
  href?: string;
  /** Trailing control, e.g. a copy chip. */
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-xs leading-4 text-jumpa-neutral-500">
        {label}
      </span>
      <span className="flex min-w-0 items-center gap-2">
        <span className="flex min-w-0 flex-col items-end gap-0.5 text-right">
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-xs leading-4 font-semibold text-jumpa-primary-600 tap active:scale-[0.98]"
            >
              {value}
              <ArrowUpRightIcon className="size-3.5 shrink-0" />
            </a>
          ) : (
            <span className="text-xs leading-4 font-semibold break-all text-jumpa-black">
              {value}
            </span>
          )}
          {note ? (
            <span className="text-2xs leading-3 text-jumpa-neutral-450">
              {note}
            </span>
          ) : null}
        </span>
        {action}
      </span>
    </div>
  );
}
