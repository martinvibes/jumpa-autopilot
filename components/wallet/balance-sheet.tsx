"use client";

import type { ComponentType, SVGProps } from "react";
import { ArrowUpRightIcon } from "@/components/ui/icons/arrow-up-right";
import { BadgePercentIcon } from "@/components/ui/icons/badge-percent";
import { WalletPlusIcon } from "@/components/ui/icons/wallet-plus";
import { SheetPortal } from "@/components/ui/sheet-portal";
import { displayQor } from "@/lib/format";
import { qorNumber } from "@/lib/transfer";

type Bucket = {
  id: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  caption: string;
  amount: string | null;
};

/** Figma draws these as zero-height lines, so the height has to come back out. */
function BucketRule() {
  return <span className="-mb-px h-px w-full bg-jumpa-neutral-95" />;
}

/** Where the QOR sits: the vault Autopilot fills, and the wallet it fills from. */
export function BalanceSheet({
  savedQor,
  walletQor,
  vaultUrl,
  onClose,
}: {
  savedQor: string | null;
  walletQor: string | null;
  vaultUrl?: string;
  onClose: () => void;
}) {
  const total = qorNumber(savedQor) + qorNumber(walletQor);
  const buckets: Bucket[] = [
    {
      id: "saved",
      Icon: BadgePercentIcon,
      label: "Savings vault",
      caption: "Autopilot's saves and your top ups",
      amount: savedQor,
    },
    {
      id: "wallet",
      Icon: WalletPlusIcon,
      label: "Wallet",
      caption: "Ready to send, save or spend",
      amount: walletQor,
    },
  ];

  return (
    <SheetPortal onClose={onClose}>
      <div className="flex flex-col gap-4 pb-1">
        <div className="flex flex-col gap-2">
          <h2 className="text-base font-medium text-jumpa-black">
            Your Balance Overview
          </h2>
          <div className="flex flex-col gap-1">
            <p className="text-headline font-semibold text-jumpa-black">
              {displayQor(String(total), 4)} QOR
            </p>
            <p className="text-base font-medium text-jumpa-neutral-300">
              Total balance
            </p>
          </div>
        </div>

        <ul className="flex flex-col gap-4 rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-6 py-5">
          {buckets.map(({ id, Icon, label, caption, amount }, index) => (
            <li key={id} className="flex flex-col gap-4">
              {index > 0 ? <BucketRule /> : null}
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  <Icon className="size-6 shrink-0 text-jumpa-primary-600" />
                  <span className="flex min-w-0 flex-col justify-center">
                    <span className="text-sm font-medium text-jumpa-black">
                      {label}
                    </span>
                    <span className="text-xs leading-3.5 text-jumpa-neutral-300">
                      {caption}
                    </span>
                  </span>
                </span>
                <span className="shrink-0 text-right text-base font-semibold text-jumpa-black">
                  {displayQor(amount, 4)} QOR
                </span>
              </div>
            </li>
          ))}
        </ul>

        {vaultUrl ? (
          <a
            href={vaultUrl}
            target="_blank"
            rel="noreferrer"
            className="tap flex items-center justify-center gap-1.5 text-sm leading-4 font-semibold text-jumpa-primary-600 active:scale-[0.98]"
          >
            View the vault on the explorer
            <ArrowUpRightIcon className="size-4" />
          </a>
        ) : null}
      </div>
    </SheetPortal>
  );
}
