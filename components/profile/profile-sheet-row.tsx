"use client";

import { type ReactNode, useState } from "react";
import { SettingAction } from "@/components/ui/setting-row";
import { SheetPortal } from "@/components/ui/sheet-portal";

/** A setting row whose detail opens in a bottom sheet. */
export function ProfileSheetRow({
  icon,
  label,
  value,
  title,
  sub,
  children,
}: {
  /** An element, not a component: this row is rendered from server pages. */
  icon: ReactNode;
  label: string;
  value?: string;
  title: string;
  sub?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <SettingAction
        icon={icon}
        label={label}
        value={value}
        onClick={() => setOpen(true)}
      />
      {open ? (
        <SheetPortal onClose={() => setOpen(false)}>
          <div className="flex flex-col gap-1.5 pt-1 pb-5 text-center">
            <h2 className="text-base leading-5 font-semibold text-jumpa-black">
              {title}
            </h2>
            {sub ? (
              <p className="text-xs leading-4 text-jumpa-neutral-500">{sub}</p>
            ) : null}
          </div>
          <div className="flex flex-col gap-4">{children}</div>
        </SheetPortal>
      ) : null}
    </>
  );
}
