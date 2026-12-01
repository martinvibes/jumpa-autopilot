"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ComponentType, type SVGProps, useEffect, useState } from "react";
import { ReceiveOptionsSheet } from "@/components/transfer/receive-options-sheet";
import { SendOptionsSheet } from "@/components/transfer/send-options-sheet";
import { ArrowDownRightAltIcon } from "@/components/ui/icons/arrow-down-right-alt";
import { ArrowUpRightIcon } from "@/components/ui/icons/arrow-up-right";
import { ChevronDownIcon } from "@/components/ui/icons/chevron-down";
import { EyeIcon } from "@/components/ui/icons/eye";
import { EyeOffIcon } from "@/components/ui/icons/eye-off";
import { RefreshCwIcon } from "@/components/ui/icons/refresh-cw";
import { WalletPlusIcon } from "@/components/ui/icons/wallet-plus";
import { BalanceSheet } from "@/components/wallet/balance-sheet";
import { cn } from "@/lib/cn";
import { displayQor } from "@/lib/format";

/** Stands in for the digits while the balance is hidden. */
const MASK = "*".repeat(6);

/** Frosted chip over the purple card. */
const GLASS = "bg-jumpa-white/5 inset-ring inset-ring-jumpa-white/35";

const PILL =
  "flex h-11.5 items-center justify-center gap-0.5 rounded-pill bg-jumpa-neutral-95/20 text-sm shadow-jumpa-glass leading-none font-medium tracking-jumpa-snug text-jumpa-violet-950 tap active:scale-95";

const STORAGE_KEY = "autopilot_balance_visible";

type Sheet = "details" | "send" | "receive" | null;

type Pill = {
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** A route, or the chooser sheet the pill raises instead. */
  to: { href: string } | { sheet: "send" | "receive" };
  flip?: boolean;
};

/** Jumpa's money pills: Send and Deposit raise their chooser, the vault moves are screens. */
const PILLS: Pill[] = [
  {
    label: "Send",
    Icon: ArrowDownRightAltIcon,
    to: { sheet: "send" },
    flip: true,
  },
  { label: "Deposit", Icon: ArrowDownRightAltIcon, to: { sheet: "receive" } },
  { label: "Top up", Icon: WalletPlusIcon, to: { href: "/top-up" } },
  { label: "Cash out", Icon: ArrowUpRightIcon, to: { href: "/cash-out" } },
];

/**
 * Savings on Jumpa's purple card, the wallet they come from, and the money
 * pills under it. The eye masks both amounts, the chip opens the breakdown,
 * and refresh re-reads the chain.
 */
export function BalancePanel({
  savedQor,
  walletQor,
  vaultUrl,
}: {
  /** null when the vault could not be read. */
  savedQor: string | null;
  walletQor: string | null;
  /** The vault on the explorer, once setup has deployed it. */
  vaultUrl?: string;
}) {
  const router = useRouter();
  const [visible, setVisible] = useState(true);
  const [sheet, setSheet] = useState<Sheet>(null);
  // Each tap adds a full turn, so the icon spins forward without snapping back.
  const [turns, setTurns] = useState(0);
  const ToggleIcon = visible ? EyeOffIcon : EyeIcon;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) setVisible(saved === "true");
    } catch {}
  }, []);

  const toggle = () =>
    setVisible((on) => {
      try {
        localStorage.setItem(STORAGE_KEY, String(!on));
      } catch {}
      return !on;
    });

  return (
    <section className="flex flex-col gap-3.75">
      <div className="relative isolate overflow-hidden rounded-row bg-jumpa-primary-600 pt-4.75 pb-4.5 pl-5">
        <BalanceCardArt />

        <div className="flex flex-col items-start gap-2.5">
          <button
            type="button"
            onClick={() => setSheet("details")}
            aria-haspopup="dialog"
            aria-expanded={sheet === "details"}
            className={cn(
              "tap flex h-7 items-center justify-center gap-1.25 rounded-pill pr-2.5 pl-3.5 text-xs leading-2.5 font-medium tracking-jumpa-snug text-jumpa-white active:scale-95",
              GLASS,
            )}
          >
            Saved by Autopilot
            <ChevronDownIcon className="size-4" />
          </button>

          <p className="flex h-8.5 items-center gap-2 text-jumpa-white">
            <span className="flex items-baseline gap-1.5 font-semibold tracking-jumpa-snug">
              <span className="text-3xl leading-8.5">
                {visible ? displayQor(savedQor, 4) : MASK}
              </span>
              {visible ? (
                <span className="text-xl leading-8.5 text-jumpa-alt-400">
                  QOR
                </span>
              ) : null}
            </span>
            <button
              type="button"
              onClick={toggle}
              aria-label={visible ? "Hide balance" : "Show balance"}
              className="tap active:scale-90"
            >
              <ToggleIcon className="size-6" />
            </button>
          </p>

          <p className="text-xs leading-3.5 font-medium text-jumpa-white/80">
            Wallet{" "}
            <span className="font-semibold text-jumpa-white">
              {visible ? `${displayQor(walletQor)} QOR` : MASK}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setTurns((count) => count + 1);
            router.refresh();
          }}
          aria-label="Refresh balance"
          className={cn(
            "tap absolute top-4 right-4.25 flex size-8.25 items-center justify-center rounded-pill text-jumpa-white active:scale-95",
            GLASS,
          )}
        >
          <RefreshCwIcon
            style={{ transform: `rotate(${turns * 360}deg)` }}
            className="size-4.75 transition-transform duration-700 ease-jumpa"
          />
        </button>
      </div>

      <nav className="grid grid-cols-[70fr_92fr_86fr_96fr] gap-2.25">
        {PILLS.map(({ label, Icon, to, flip }) => {
          const body = (
            <>
              <Icon
                className={cn(
                  "size-5.5 text-jumpa-primary-600",
                  flip && "-scale-y-100",
                )}
              />
              {label}
            </>
          );
          return "sheet" in to ? (
            <button
              key={label}
              type="button"
              onClick={() => setSheet(to.sheet)}
              aria-haspopup="dialog"
              aria-expanded={sheet === to.sheet}
              className={PILL}
            >
              {body}
            </button>
          ) : (
            <Link key={label} prefetch href={to.href} className={PILL}>
              {body}
            </Link>
          );
        })}
      </nav>

      {sheet === "details" ? (
        <BalanceSheet
          savedQor={savedQor}
          walletQor={walletQor}
          vaultUrl={vaultUrl}
          onClose={() => setSheet(null)}
        />
      ) : null}

      {sheet === "send" ? (
        <SendOptionsSheet onClose={() => setSheet(null)} />
      ) : null}

      {sheet === "receive" ? (
        <ReceiveOptionsSheet onClose={() => setSheet(null)} />
      ) : null}
    </section>
  );
}

/** Frosted swirls (pinned right) and the soft orb (pinned left) behind the balance. */
function BalanceCardArt() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10"
    >
      <Image
        src="/images/home/card-swirl.svg"
        alt=""
        width={225}
        height={150}
        className="absolute top-0 -right-12 max-w-none -rotate-[8.67deg]"
      />
      <Image
        src="/images/home/card-swirl.svg"
        alt=""
        width={225}
        height={150}
        className="absolute top-6.25 -right-18 max-w-none rotate-[10.54deg]"
      />
      <Image
        src="/images/home/card-orb.svg"
        alt=""
        width={139}
        height={139}
        className="absolute top-3.25 -left-4.5 max-w-none -rotate-[41.32deg]"
      />
    </div>
  );
}
