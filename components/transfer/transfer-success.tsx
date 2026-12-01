"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useState } from "react";
import { TransferHeader } from "@/components/transfer/transfer-header";
import { Button } from "@/components/ui/button";
import { ArrowUpRightIcon } from "@/components/ui/icons/arrow-up-right";
import { ShieldCheckIcon } from "@/components/ui/icons/shield-check";

const ACTION =
  "tap flex h-13 flex-1 items-center justify-center gap-2 rounded-tile bg-jumpa-neutral-50 " +
  "text-base leading-4 font-medium text-jumpa-black active:scale-[0.98]";

/** Terminal screen for every money move. "More details" reveals the receipt rows. */
export function TransferSuccess({
  back = "/home",
  amount,
  title = "Payment Successful",
  note,
  details,
  explorer,
  ctaLabel = "Go to Home",
  ctaHref = "/home",
}: {
  back?: string;
  amount: string;
  title?: string;
  note?: ReactNode;
  /** Receipt rows revealed by "More details". */
  details?: ReactNode;
  /** The transaction on the explorer. */
  explorer?: string;
  ctaLabel?: string;
  ctaHref?: string;
}) {
  const router = useRouter();
  const [showDetails, setShowDetails] = useState(false);

  // `replace`, never a history step: going back from a receipt would re-enter the spent form.
  const leave = (href: string) => {
    router.replace(href);
    router.refresh();
  };

  return (
    <div className="flex min-h-dvh flex-col px-4.5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
      <TransferHeader
        back={back}
        onBack={() => leave(back)}
        action={
          <Image
            src="/logo/wordmark/purple.png"
            alt="Jumpa"
            width={384}
            height={80}
            className="h-5.25 w-24"
          />
        }
      />

      <div className="mt-11.5 flex flex-col items-center text-center">
        {/* The export carries the glow bleed; negative margins collapse it to the badge. */}
        <Image
          src="/images/transfer/payment-success.svg"
          alt=""
          width={199}
          height={250}
          priority
          className="-mt-7.75 -mb-20.5 h-62.5 w-49.75 max-w-none animate-pop-in"
        />

        <div className="mt-8.75 flex flex-col items-center gap-1">
          <p className="text-receipt leading-14.5 font-bold text-jumpa-black">
            {amount}
          </p>
          <p className="text-xl leading-6.75 font-medium text-jumpa-black">
            {title}
          </p>
          {note ? (
            <div className="text-xs leading-5 text-jumpa-black">{note}</div>
          ) : null}
        </div>
      </div>

      {/* mt-auto alone: any top padding here pushes the receipt state off screen. */}
      <div className="mt-auto flex flex-col gap-4.5 pt-6">
        {showDetails && details ? details : null}

        <div className="flex h-17.5 items-center gap-2 rounded-card border border-jumpa-neutral-100 p-2.25">
          {showDetails ? null : (
            <button
              type="button"
              onClick={() => setShowDetails(true)}
              disabled={!details}
              className={`${ACTION} disabled:opacity-50`}
            >
              <ShieldCheckIcon className="size-6 text-jumpa-primary-600" />
              More details
            </button>
          )}
          {explorer ? (
            <a
              href={explorer}
              target="_blank"
              rel="noreferrer"
              className={ACTION}
            >
              <ArrowUpRightIcon className="size-6 text-jumpa-primary-600" />
              Explorer
            </a>
          ) : null}
        </div>

        <Button variant="gradient" size="lg" onClick={() => leave(ctaHref)}>
          {ctaLabel}
        </Button>
      </div>
    </div>
  );
}
