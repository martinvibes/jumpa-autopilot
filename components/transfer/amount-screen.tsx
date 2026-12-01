"use client";

import type { ReactNode } from "react";
import { AmountStep } from "@/components/transfer/amount-step";
import { CloseButton } from "@/components/transfer/close-button";

type AmountStepProps = Parameters<typeof AmountStep>[0];

/** "To <recipient>" header over the amount canvas. */
export function AmountScreen({
  lead = "To",
  recipient,
  onClose,
  closeLabel = "Cancel transfer",
  ...step
}: AmountStepProps & {
  /** Word before the recipient. */
  lead?: string;
  recipient: ReactNode;
  onClose: () => void;
  closeLabel?: string;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center gap-3 px-4.5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-4">
        <CloseButton onClick={onClose} label={closeLabel} />
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
          <span className="shrink-0 text-lg leading-4 font-medium text-jumpa-black">
            {lead}
          </span>
          {recipient}
        </div>
        <span aria-hidden="true" className="size-9.5 shrink-0" />
      </header>

      <AmountStep {...step} />
    </div>
  );
}
