"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { TriangleWarningIcon } from "@/components/ui/icons/triangle-warning";
import { SheetPortal } from "@/components/ui/sheet-portal";
import { triggerHaptic } from "@/lib/haptics";

/** A failed money move, in words the saver can act on. Portalled over the flow's own stacking. */
export function ResultSheet({
  title,
  message,
  retryLabel = "Try again",
  onRetry,
  onClose,
}: {
  title: string;
  message: string;
  retryLabel?: string;
  /** Omitted when trying again cannot help; the sheet then only closes. */
  onRetry?: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    triggerHaptic("heavy");
  }, []);

  return (
    <SheetPortal onClose={onClose} className="px-6 pb-7.5">
      <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-jumpa-danger-50 text-jumpa-danger">
        <TriangleWarningIcon className="size-8" />
      </span>

      <h2 className="mt-4 text-center text-xl leading-6 font-bold text-jumpa-black">
        {title}
      </h2>

      <p className="mt-3 text-center text-sm leading-5 text-jumpa-neutral-700">
        {message}
      </p>

      {onRetry ? (
        <Button
          variant="gradientSheet"
          size="lg"
          className="mt-6"
          onClick={onRetry}
        >
          {retryLabel}
        </Button>
      ) : null}

      <Button size="lg" className={onRetry ? "mt-2" : "mt-6"} onClick={onClose}>
        Close
      </Button>
    </SheetPortal>
  );
}
