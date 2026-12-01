"use client";

import { QorMark } from "@/components/transfer/qor-mark";
import { CheckIcon } from "@/components/ui/icons/check";
import { SheetPortal } from "@/components/ui/sheet-portal";
import {
  DEPOSIT_NETWORKS,
  type DepositNetworkId,
} from "@/components/wallet/networks";

/** Which address format the sender's wallet uses. Both land in the same wallet. */
export function NetworkSheet({
  selected,
  onSelect,
  onClose,
}: {
  selected: DepositNetworkId;
  onSelect: (id: DepositNetworkId) => void;
  onClose: () => void;
}) {
  return (
    <SheetPortal onClose={onClose}>
      <h2 className="pt-1 text-center text-base leading-5 font-semibold text-jumpa-black">
        Select network
      </h2>
      <p className="mt-2 text-center text-xs leading-4.5 text-jumpa-neutral-400">
        Choose the network the sender will use for QOR. Both addresses reach
        this same wallet.
      </p>

      <ul className="mt-5 flex flex-col gap-2">
        {DEPOSIT_NETWORKS.map((network) => {
          const active = network.id === selected;
          return (
            <li key={network.id}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(network.id)}
                className={`tap flex w-full items-center gap-3 rounded-surface px-4 py-3 text-left active:scale-[0.99] ${
                  active
                    ? "bg-jumpa-primary-50 ring-1 ring-jumpa-primary-600"
                    : "bg-jumpa-neutral-50"
                }`}
              >
                <QorMark size="md" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm leading-4.5 font-semibold text-jumpa-black">
                    {network.name}
                  </span>
                  <span className="truncate text-2xs leading-3.5 text-jumpa-neutral-400">
                    {network.caption}
                  </span>
                </span>
                {active ? (
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-jumpa-primary-600 text-jumpa-white">
                    <CheckIcon className="size-3" />
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </SheetPortal>
  );
}
