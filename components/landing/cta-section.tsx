import Image from "next/image";
import type { CSSProperties } from "react";
import { CLOSING, CTA } from "@/components/landing/content";
import { LandingButton } from "@/components/landing/landing-button";
import { PhoneShot } from "@/components/landing/phone-shot";
import { revealStep } from "@/components/landing/reveal";

const IMG = "/images/landing";

/** Enough sets to cover a 3840 screen with one to spare, so the loop never shows its end. */
const COPIES = 5;
const MARQUEE = { "--copies": COPIES, "--marquee-s": "40s" } as CSSProperties;
const SETS = Array.from({ length: COPIES }, (_, copy) => copy);

const BUBBLE =
  "glass-landing-pill absolute rounded-u-18 px-16 py-10 font-medium text-u-13/18 -tracking-u-0.25 md:rounded-u-25 md:px-24 md:py-16 md:text-u-18/26";

function FeatureMarquee() {
  return (
    <div className="overflow-clip pb-40 md:pb-56">
      <ul
        aria-label="QoreChain features Autopilot uses"
        style={MARQUEE}
        className="flex w-max animate-marquee-x"
      >
        {SETS.map((copy) =>
          CLOSING.marquee.map((item) => (
            <li
              key={`${copy}-${item}`}
              aria-hidden={copy > 0 || undefined}
              className="shrink-0 pr-10 md:pr-20"
            >
              <span className="glass-landing-pill flex h-40 items-center rounded-full px-18 font-medium text-jumpa-white text-u-13/18 md:h-56 md:px-26 md:text-u-18/24">
                {item}
              </span>
            </li>
          )),
        )}
      </ul>
    </div>
  );
}

export function CtaSection() {
  return (
    <section className="relative overflow-clip bg-[image:var(--gradient-jumpa-cta-band-mobile)] md:bg-[image:var(--gradient-jumpa-cta-band)]">
      <span
        aria-hidden="true"
        className="absolute inset-0 hidden bg-[image:var(--gradient-jumpa-cta-band-fade)] mix-blend-multiply md:block"
      />
      <div className="relative mx-auto w-402 px-20 pt-56 text-center md:flex md:w-1440 md:items-start md:justify-between md:px-89 md:pt-130 md:text-left">
        <div className="md:w-700">
          <h2 className="reveal font-extrabold text-jumpa-ink text-u-40/40.75 -tracking-u-2 md:text-u-80/84 md:-tracking-u-4.25">
            {CLOSING.heading.lead}
            <span className="text-jumpa-primary-600">
              {CLOSING.heading.accent}
            </span>
          </h2>
          <p
            style={revealStep(1)}
            className="reveal mt-18 text-jumpa-ink-muted text-u-16/23.5 -tracking-u-0.5 md:mt-30 md:w-600 md:text-u-20/30"
          >
            {CLOSING.subhead}
          </p>
          <div
            style={revealStep(2)}
            className="reveal mt-26 flex flex-wrap items-center justify-center gap-10 md:mt-40 md:justify-start md:gap-14"
          >
            <LandingButton
              href={CTA.open.href}
              className="h-53.5 px-30 text-u-15.5/24.25 -tracking-u-0.5 md:h-54.75 md:px-34 md:text-u-16/24.75"
            >
              {CTA.open.label}
            </LandingButton>
            <LandingButton
              href={CTA.github.href}
              tone="outline"
              className="h-53.5 px-26 text-u-15.5/24.25 -tracking-u-0.5 md:h-54.75 md:px-30 md:text-u-16/24.75"
            >
              {CTA.github.label}
            </LandingButton>
          </div>
        </div>

        <div className="reveal-zoom relative mx-auto mt-40 h-470 w-330 md:mx-0 md:mt-0 md:h-620 md:w-470">
          <Image
            src={`${IMG}/cta-glow.webp`}
            width={823}
            height={219}
            sizes="(min-width: 1440px) 823px, 57vw"
            alt=""
            className="absolute top-330 -left-150 h-219 w-823 max-w-none blur-u-30 md:top-450"
          />
          <PhoneShot
            src={`${IMG}/shot-allowed.webp`}
            alt="Autopilot saving 0.5 QOR after the chain allowed it"
            sizes="(min-width: 1440px) 290px, (min-width: 768px) 20vw, 55vw"
            className="absolute top-0 left-1/2 h-470 w-216 -translate-x-1/2 md:h-620 md:w-286"
          />
          <p
            style={revealStep(3)}
            className={`${BUBBLE} reveal top-70 -left-6 bg-jumpa-primary-50 text-jumpa-ink-muted md:top-110 md:-left-40`}
          >
            {CLOSING.bubbles.ask}
          </p>
          <p
            style={revealStep(4)}
            className={`${BUBBLE} reveal top-330 -right-6 w-180 bg-jumpa-danger-50 text-left text-jumpa-danger md:top-400 md:-right-60 md:w-260`}
          >
            {CLOSING.bubbles.refused}
          </p>
        </div>
      </div>
      <div className="relative mt-48 md:mt-70">
        <FeatureMarquee />
      </div>
    </section>
  );
}
