import Image from "next/image";
import type { ReactNode } from "react";
import { Art } from "@/components/landing/art";
import type { FeatureId } from "@/components/landing/content";
import { SLIDE_IMAGE } from "@/components/landing/slide-image";
import { StatusPill } from "@/components/landing/status-pill";
import { ArrowUpRightIcon } from "@/components/ui/icons/arrow-up-right";
import { CircleStopIcon } from "@/components/ui/icons/circle-stop";
import { ShieldCheckIcon } from "@/components/ui/icons/shield-check";

const IMG = "/images/landing";

/** Sample rows mirror the demo rule; they illustrate the card, not live data. */
const RULE_ROWS = [
  ["Most per save", "1 QOR"],
  ["Most per day", "3 QOR"],
  ["Can only call", "vault.deposit()"],
  ["Key expires", "in 7 days"],
] as const;

const ROW = "flex items-center justify-between gap-12 text-u-14/20";

function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-x-30 bottom-30 rounded-u-22 bg-jumpa-white p-18 shadow-landing-pin">
      {children}
    </div>
  );
}

/** Each card's lower half, in the card's own 394-unit frame. */
export function FeatureVisual({
  id,
  slide = false,
}: {
  id: FeatureId;
  slide?: boolean;
}) {
  switch (id) {
    case "chat":
      return (
        <div className="absolute bottom-0 left-1/2 h-228 w-236 -translate-x-1/2 overflow-clip rounded-t-u-28 border-u-6 border-b-0 border-jumpa-ink bg-jumpa-white shadow-landing-mock">
          <Image
            src={`${IMG}/shot-intro.webp`}
            width={786}
            height={1704}
            sizes="(min-width: 1440px) 236px, (min-width: 768px) 17vw, 55vw"
            alt=""
            {...(slide ? SLIDE_IMAGE : {})}
            className="size-full object-cover object-bottom"
          />
        </div>
      );
    case "scheduled":
      return (
        <Image
          src={`${IMG}/feature-save.webp`}
          width={791}
          height={944}
          sizes="(min-width: 1440px) 394px, (min-width: 768px) 28vw, 90vw"
          alt=""
          {...(slide ? SLIDE_IMAGE : {})}
          className="absolute inset-0 -z-10 size-full object-cover object-bottom"
        />
      );
    case "limits":
      return (
        <Panel>
          <div className="flex items-center justify-between">
            <p className="font-semibold text-jumpa-black text-u-15/20">
              Savings rule
            </p>
            <StatusPill tone="allowed" className="px-10 py-3 text-u-11/15">
              Enforced on chain
            </StatusPill>
          </div>
          <div className="mt-12 flex flex-col gap-8 border-jumpa-neutral-100 border-t pt-12">
            {RULE_ROWS.map(([label, value]) => (
              <p key={label} className={ROW}>
                <span className="text-jumpa-neutral-400">{label}</span>
                <span className="font-medium text-jumpa-black">{value}</span>
              </p>
            ))}
          </div>
        </Panel>
      );
    case "quantum":
      return (
        <>
          <Art
            src={`${IMG}/security-glow-b.svg`}
            className="absolute top-230 -left-58 h-323.5 w-510"
          />
          <Art
            src={`${IMG}/padlock.svg`}
            className="absolute bottom-60 left-1/2 h-118 w-77 -translate-x-1/2"
          />
          <div className="absolute inset-x-0 bottom-28 flex justify-center gap-8">
            <StatusPill tone="signed" className="px-12 py-5 text-u-12/16">
              ML-DSA-87
            </StatusPill>
            <StatusPill tone="contract" className="px-12 py-5 text-u-12/16">
              + secp256k1
            </StatusPill>
          </div>
        </>
      );
    case "revoke":
      return (
        <Panel>
          <div className="flex items-center gap-12">
            <span className="flex size-40 shrink-0 items-center justify-center rounded-full bg-jumpa-primary-50 text-jumpa-primary-600">
              <ShieldCheckIcon className="size-22" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-jumpa-black text-u-14/20">
                Agent key
              </p>
              <p className="text-jumpa-neutral-400 text-u-12/16">
                Linked, saving within your rule
              </p>
            </div>
          </div>
          <span className="mt-14 flex h-44 items-center justify-center gap-8 rounded-full bg-jumpa-danger-50 font-semibold text-jumpa-danger text-u-14/20">
            <CircleStopIcon className="size-18" />
            Revoke agent
          </span>
        </Panel>
      );
    case "receipts":
      return (
        <Panel>
          <div className="flex flex-col gap-12">
            <p className={ROW}>
              <span className="font-medium text-jumpa-black">Save 0.5 QOR</span>
              <StatusPill tone="allowed" className="px-10 py-3 text-u-11/15">
                Allowed by chain
              </StatusPill>
            </p>
            <p className={ROW}>
              <span className="font-medium text-jumpa-black">Save 2 QOR</span>
              <StatusPill tone="refused" className="px-10 py-3 text-u-11/15">
                Refused by chain
              </StatusPill>
            </p>
            <p className="flex items-center gap-6 border-jumpa-neutral-100 border-t pt-12 font-mono text-jumpa-primary-600 text-u-12/16">
              00DA940A…E7852DD
              <ArrowUpRightIcon className="size-14" />
            </p>
          </div>
        </Panel>
      );
  }
}
