"use client";

import type { ReactNode } from "react";
import { CloseButton } from "@/components/transfer/close-button";
import { Button } from "@/components/ui/button";
import { SheetPortal } from "@/components/ui/sheet-portal";

/** Confirmation sheet shared by every money move; `children` is the boxed detail list. */
export function ReviewSheet({
  title = "Review",
  summary,
  headline,
  headlineNote,
  headlineLabel = "RECIPIENT GETS",
  confirmLabel = "Confirm",
  busy,
  busyLabel = "Signing…",
  onConfirm,
  onClose,
  children,
}: {
  title?: string;
  summary?: ReactNode;
  headline: string;
  /** Second line under the figure. */
  headlineNote?: string;
  headlineLabel?: string;
  confirmLabel?: string;
  /** Signing and broadcasting; the button holds until the chain answers. */
  busy?: boolean;
  busyLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  // A sheet dismissed mid-broadcast would hide the outcome, so it stays up while busy.
  const close = () => {
    if (!busy) onClose();
  };

  return (
    <SheetPortal onClose={close}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg leading-normal font-medium text-jumpa-black">
            {title}
          </h2>
          <CloseButton onClick={close} label="Close review" size="sm" />
        </div>

        {summary ?? null}

        <span className="-mb-px block h-px w-full bg-jumpa-neutral-100" />

        <div className="flex flex-col gap-2">
          <p className="text-2xs leading-2.5 text-jumpa-black/50">
            {headlineLabel}
          </p>
          <p className="text-headline leading-none font-medium text-jumpa-black">
            {headline}
          </p>
          {headlineNote ? (
            <p className="text-xs leading-4 font-medium text-jumpa-neutral-425">
              {headlineNote}
            </p>
          ) : null}
        </div>

        <span className="-mb-px block h-px w-full bg-jumpa-neutral-100" />

        {children}
      </div>

      <Button
        variant="gradient"
        size="lg"
        className="mt-6"
        disabled={busy}
        aria-busy={busy}
        onClick={onConfirm}
      >
        {busy ? busyLabel : confirmLabel}
      </Button>
    </SheetPortal>
  );
}
