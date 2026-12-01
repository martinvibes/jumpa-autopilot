"use client";

import Image from "next/image";
import { CloseButton } from "@/components/transfer/close-button";
import { Button } from "@/components/ui/button";
import { LocalTime } from "@/components/ui/local-time";
import { SheetPortal } from "@/components/ui/sheet-portal";
import { cn } from "@/lib/cn";
import type { Notification } from "@/lib/notifications";

/** The full notification in a sheet; View Details opens its receipt or its screen. */
export function NotificationDetail({
  item,
  onClose,
  onReceipt,
}: {
  item: Notification;
  onClose: () => void;
  /** Swaps this sheet for the receipt. */
  onReceipt: () => void;
}) {
  return (
    <SheetPortal onClose={onClose}>
      <div className="flex flex-col gap-4 pb-2">
        <div className="flex items-start justify-between gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-linear-to-b from-jumpa-primary-600 to-jumpa-primary-400">
            <Image
              src="/logo/mark/lemon.png"
              alt=""
              width={29}
              height={14}
              className="w-6"
            />
          </span>
          <CloseButton onClick={onClose} label="Close notification" size="sm" />
        </div>

        <div className="flex flex-col gap-1.5">
          <h2
            className={cn(
              "text-base leading-5 font-medium",
              item.tone === "danger"
                ? "text-jumpa-rose-500"
                : "text-jumpa-black",
            )}
          >
            {item.title}
          </h2>
          <p className="text-2xs leading-3.5 font-medium text-jumpa-neutral-265">
            <LocalTime at={item.at} />
          </p>
        </div>

        <span className="-mb-px block h-px w-full bg-jumpa-neutral-95" />

        <p className="text-xs leading-5 text-jumpa-black">{item.body}</p>
      </div>

      <div className="mt-6">
        {item.receipt ? (
          <Button variant="gradient" size="lg" onClick={onReceipt}>
            View Details
          </Button>
        ) : item.href ? (
          <Button href={item.href} variant="gradient" size="lg">
            View Details
          </Button>
        ) : (
          <Button variant="gradient" size="lg" onClick={onClose}>
            Done
          </Button>
        )}
      </div>
    </SheetPortal>
  );
}
