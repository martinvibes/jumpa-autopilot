"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ComponentType, type SVGProps, useEffect, useState } from "react";
import { ArrowDownRightAltIcon } from "@/components/ui/icons/arrow-down-right-alt";
import { EyeIcon } from "@/components/ui/icons/eye";
import { EyeOffIcon } from "@/components/ui/icons/eye-off";
import { MoneybagIcon } from "@/components/ui/icons/moneybag";
import { RefreshCwIcon } from "@/components/ui/icons/refresh-cw";
import { ShieldCheckOutlineIcon } from "@/components/ui/icons/shield-check-outline";
import { WalletPlusIcon } from "@/components/ui/icons/wallet-plus";
import { cn } from "@/lib/cn";
import { displayQor } from "@/lib/format";
import { chatWith } from "@/lib/routes";

/** Stands in for the digits while the balance is hidden. */
const MASK = "*".repeat(6);

/** Frosted chip over the purple card. */
const GLASS = "bg-jumpa-white/5 inset-ring inset-ring-jumpa-white/35";

const PILL =
  "flex h-11.5 items-center justify-center gap-0.5 rounded-pill bg-jumpa-neutral-95/20 text-sm shadow-jumpa-glass leading-none font-medium tracking-jumpa-snug text-jumpa-violet-950 tap active:scale-95";

const STORAGE_KEY = "autopilot_balance_visible";

type Pill = {
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  href: string;
  external?: boolean;
  flip?: boolean;
};

/**
 * Savings on Jumpa's purple card, the wallet they come from, and the money
 * pills under it. The eye masks both amounts; refresh re-reads the chain.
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

  const pills: Pill[] = [
    { label: "Save", Icon: WalletPlusIcon, href: chatWith("Save 0.5 QOR now") },
    {
      label: "Deposit",
      Icon: ArrowDownRightAltIcon,
      href: "/profile",
    },
    { label: "Rules", Icon: ShieldCheckOutlineIcon, href: "/rules" },
    ...(vaultUrl
      ? [{ label: "Vault", Icon: MoneybagIcon, href: vaultUrl, external: true }]
      : []),
  ];

  return (
    <section className="flex flex-col gap-3.75">
      <div className="relative isolate overflow-hidden rounded-row bg-jumpa-primary-600 pt-4.75 pb-4.5 pl-5">
        <BalanceCardArt />

        <div className="flex flex-col items-start gap-2.5">
          <span
            className={cn(
              "flex h-7 items-center justify-center rounded-pill px-3.5 text-xs leading-2.5 font-medium tracking-jumpa-snug text-jumpa-white",
              GLASS,
            )}
          >
            Saved by Autopilot
          </span>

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

      <nav
        className={cn(
          "grid gap-2.25",
          pills.length === 4 ? "grid-cols-4" : "grid-cols-3",
        )}
      >
        {pills.map(({ label, Icon, href, external, flip }) => {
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
          return external ? (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer"
              className={PILL}
            >
              {body}
            </a>
          ) : (
            <Link key={label} prefetch href={href} className={PILL}>
              {body}
            </Link>
          );
        })}
      </nav>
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
