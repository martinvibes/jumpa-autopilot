import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

// Bordered form fields shared by the sheets that sign something: new plan, add payee.

export const INPUT =
  "min-w-0 flex-1 bg-transparent text-sm leading-4 font-medium text-jumpa-primary-950 outline-none placeholder:text-jumpa-neutral-425";

/** Digits and one point, six places at most: QOR's own precision. */
export const sanitiseQor = (raw: string) => {
  const [whole, ...rest] = raw.replace(/[^\d.]/g, "").split(".");
  return rest.length ? `${whole}.${rest.join("").slice(0, 6)}` : whole;
};

/** Label over a bordered field, with a hint or the error under it. */
export function Field({
  label,
  hint,
  invalid,
  children,
}: {
  label: string;
  hint?: ReactNode;
  invalid?: boolean;
  children: ReactNode;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is passed in as children
    <label className="flex flex-col gap-2.5">
      <span className="text-sm leading-4 font-medium text-jumpa-black">
        {label}
      </span>
      <span
        className={cn(
          "flex h-11.5 items-center gap-2 rounded-surface border bg-jumpa-white px-3",
          invalid ? "border-jumpa-danger" : "border-jumpa-grey-100",
        )}
      >
        {children}
      </span>
      {hint ? (
        <span className="text-caption leading-3.5 text-jumpa-neutral-500">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

export const Unit = ({ children = "QOR" }: { children?: string }) => (
  <span className="shrink-0 text-xs leading-4 font-semibold text-jumpa-primary-600">
    {children}
  </span>
);
