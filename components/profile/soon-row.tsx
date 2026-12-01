import type { ComponentType, SVGProps } from "react";
import { SOON } from "@/components/ui/soon-tag";

/** A setting that is not live yet: muted, with a Soon pill in place of the chevron. */
export function SoonRow({
  Icon,
  label,
}: {
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
}) {
  return (
    <div
      aria-disabled="true"
      className="flex items-center justify-between gap-3"
    >
      <span className={`flex items-center gap-2 ${SOON}`}>
        <Icon className="size-6 shrink-0 text-jumpa-primary-600" />
        <span className="text-xs leading-3 font-medium text-jumpa-black">
          {label}
        </span>
      </span>
      <span className="rounded-pill bg-jumpa-neutral-95 px-2 py-0.5 text-2xs leading-3 font-semibold tracking-jumpa-wide text-jumpa-neutral-450 uppercase">
        Soon
      </span>
    </div>
  );
}
