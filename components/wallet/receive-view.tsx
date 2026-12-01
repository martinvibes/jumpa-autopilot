"use client";

import { useState } from "react";
import { ChevronDownIcon } from "@/components/ui/icons/chevron-down";
import { ScreenHeader } from "@/components/ui/screen-header";
import {
  DepositDetails,
  type DepositNote,
} from "@/components/wallet/deposit-details";
import { NetworkSheet } from "@/components/wallet/network-sheet";
import {
  DEPOSIT_NETWORKS,
  type DepositNetworkId,
} from "@/components/wallet/networks";

const FAUCET = "https://dashboard.qorechain.io/faucet";

const NOTES: DepositNote[] = [
  {
    id: "testnet",
    body: (
      <>
        Send only <strong>QOR on QoreChain testnet</strong> to this address.
        Anything else cannot be recovered.
      </>
    ),
  },
  {
    id: "same-wallet",
    body: (
      <>
        The <strong>qor1</strong> and <strong>0x</strong> addresses are the same
        wallet, so either one works.
      </>
    ),
  },
  {
    id: "faucet",
    body: (
      <>
        Need test QOR?{" "}
        <a
          href={FAUCET}
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-jumpa-primary-600 underline underline-offset-2"
        >
          Get some from the faucet
        </a>
        . It shows up in Activity once it lands.
      </>
    ),
  },
];

/** Where to send QOR so it lands in this wallet, in either address format. */
export function ReceiveView({
  address,
  evmAddress,
}: {
  address: string;
  evmAddress: string;
}) {
  const [network, setNetwork] = useState<DepositNetworkId>("native");
  const [picking, setPicking] = useState(false);
  const current =
    DEPOSIT_NETWORKS.find((entry) => entry.id === network) ??
    DEPOSIT_NETWORKS[0];

  return (
    <div className="flex min-h-dvh flex-col px-4.5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
      <ScreenHeader back="/home" title="QOR" round />

      <DepositDetails
        network={current.name}
        address={network === "native" ? address : evmAddress}
        notes={NOTES}
        networkAction={
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="tap flex h-8 shrink-0 items-center gap-1 rounded-pill bg-jumpa-white px-3 text-2xs leading-4 font-semibold text-jumpa-primary-600 active:scale-95"
          >
            Change
            <ChevronDownIcon aria-hidden="true" className="size-4" />
          </button>
        }
      />

      {picking ? (
        <NetworkSheet
          selected={network}
          onSelect={(next) => {
            setNetwork(next);
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
        />
      ) : null}
    </div>
  );
}
