import type { CSSProperties } from "react";
import { Art } from "@/components/landing/art";
import { SECURITY, type SecurityId } from "@/components/landing/content";
import { revealStep } from "@/components/landing/reveal";
import { SectionBadge } from "@/components/landing/section-badge";
import { SnapCarousel } from "@/components/landing/snap-carousel";
import { StatusPill } from "@/components/landing/status-pill";
import { CheckIcon } from "@/components/ui/icons/check";
import { cn } from "@/lib/cn";

const IMG = "/images/landing";

const PANEL =
  "absolute inset-x-28 top-34 rounded-u-22 bg-jumpa-white p-18 shadow-landing-pin";

// Mirrors the mandate format in lib/mandate.ts; the signature size is ML-DSA-87's fixed length.
const MANDATE_LINES = [
  "chain: qorechain-diana",
  "allowed call: deposit()",
  "max per save: 1 QOR",
  "max per day: 3 QOR",
] as const;

const FLOW = [
  { who: "Agent key", what: "Signs the request", note: "Holds 0 QOR" },
  { who: "Relayer", what: "Submits it, pays the fee", note: "Hybrid-signed" },
  { who: "QoreChain", what: "Checks your rule", note: "Allows or refuses" },
] as const;

function Signed({ label }: { label: string }) {
  return (
    <span className="flex items-center gap-6 rounded-full bg-jumpa-primary-50 px-10 py-4 font-medium text-jumpa-primary-600 text-u-12/16">
      <CheckIcon className="size-13" />
      {label}
    </span>
  );
}

/** The upper half of each card, in the card's 394-unit frame. */
function SecurityVisual({ id }: { id: SecurityId }) {
  if (id === "quantum") {
    return (
      <>
        <Art
          src={`${IMG}/security-glow-b.svg`}
          className="absolute top-250 -left-58 h-323.5 w-510"
        />
        <div className={PANEL}>
          <p className="font-semibold text-jumpa-black text-u-14/20">
            Jumpa Autopilot mandate v1
          </p>
          <div className="mt-10 flex flex-col gap-4 border-jumpa-neutral-100 border-t pt-10 font-mono text-jumpa-neutral-500 text-u-11/16">
            {MANDATE_LINES.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <div className="mt-14 flex flex-wrap gap-6">
            <Signed label="secp256k1" />
            <Signed label="ML-DSA-87 · 4,627 bytes" />
          </div>
        </div>
      </>
    );
  }
  if (id === "keys") {
    return (
      <ol className="absolute inset-x-28 top-34 flex flex-col gap-8">
        {FLOW.map((step, i) => (
          <li
            key={step.who}
            className="flex items-center gap-12 rounded-u-18 bg-jumpa-white px-14 py-11 shadow-landing-pin"
          >
            <span className="flex size-30 shrink-0 items-center justify-center rounded-full bg-jumpa-primary-600 font-semibold text-jumpa-alt-400 text-u-13/16">
              {i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-jumpa-black text-u-14/19">
                {step.who}
              </span>
              <span className="block text-jumpa-neutral-400 text-u-12/16">
                {step.what}
              </span>
            </span>
            <StatusPill tone="contract" className="px-8 py-2 text-u-10/14">
              {step.note}
            </StatusPill>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <div className={PANEL}>
      <div className="flex items-center justify-between gap-10">
        <p className="font-semibold text-jumpa-black text-u-14/20">
          {SECURITY.refusal.request}
        </p>
        <StatusPill tone="refused" className="px-10 py-3 text-u-11/15">
          {SECURITY.refusal.label}
        </StatusPill>
      </div>
      <p className="mt-10 border-jumpa-neutral-100 border-t pt-10 text-jumpa-neutral-400 text-u-11/16">
        Chain said
      </p>
      <p className="mt-4 font-mono text-jumpa-black text-u-12/17">
        {SECURITY.refusal.reason}
      </p>
      <p className="mt-10 text-jumpa-neutral-400 text-u-11/16">
        Nothing moved. The nonce is spent.
      </p>
    </div>
  );
}

function SecurityCard({
  card,
  mobile = false,
  className,
  style,
}: {
  card: (typeof SECURITY.cards)[number];
  /** Phones get the gradient drawn for their card proportions. */
  mobile?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <article
      style={style}
      className={cn(
        "frame-394 isolate overflow-clip rounded-u-30 text-jumpa-ink",
        card.id !== "quantum"
          ? "bg-jumpa-surface"
          : mobile
            ? "bg-[image:var(--gradient-jumpa-security-card-mobile)]"
            : "bg-[image:var(--gradient-jumpa-security-card)]",
        className,
      )}
    >
      <div className="relative h-520">
        <SecurityVisual id={card.id} />
        <div className="absolute inset-x-34 bottom-36">
          <h3 className="font-semibold text-u-28/31 -tracking-u-1">
            {card.title}
          </h3>
          <p className="mt-12 text-u-16/22.5 -tracking-u-0.25 opacity-85">
            {card.body}
          </p>
        </div>
      </div>
    </article>
  );
}

export function SecuritySection() {
  return (
    <section id="security" className="scroll-mt-65 md:scroll-mt-95">
      <div className="relative mx-auto w-402 pt-56 pb-40 md:w-1440 md:px-107 md:pt-87 md:pb-80">
        <div className="px-20 md:flex md:items-end md:justify-between md:px-0">
          <div>
            <SectionBadge className="reveal">{SECURITY.badge}</SectionBadge>
            <h2
              style={revealStep(1)}
              className="reveal mt-20 font-semibold text-jumpa-ink text-u-32/37.25 -tracking-u-1.75 md:mt-30 md:w-600 md:text-u-60/70 md:-tracking-u-3.25"
            >
              {SECURITY.heading}
            </h2>
          </div>
          <p
            style={revealStep(2)}
            className="reveal mt-16 font-medium text-jumpa-black text-u-14/21.75 -tracking-u-0.5 md:mt-0 md:w-393 md:pb-8 md:text-u-20/31"
          >
            {SECURITY.subhead}
          </p>
        </div>

        <div className="mt-70 hidden grid-cols-3 gap-x-22 md:grid">
          {SECURITY.cards.map((card, i) => (
            <SecurityCard
              key={card.id}
              card={card}
              style={revealStep(i + 3)}
              className="reveal"
            />
          ))}
        </div>

        <SnapCarousel
          label={SECURITY.badge}
          count={SECURITY.cards.length}
          className="reveal mt-30 md:hidden"
          trackClassName="scroll-px-20 gap-20 px-20"
        >
          {SECURITY.cards.map((card) => (
            <SecurityCard
              key={card.id}
              card={card}
              mobile
              className="w-362 shrink-0 snap-start"
            />
          ))}
        </SnapCarousel>
      </div>
    </section>
  );
}
