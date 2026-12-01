import { preload } from "react-dom";
import { Art } from "@/components/landing/art";
import { CTA, HERO } from "@/components/landing/content";
import { countChars, HeadlineChars } from "@/components/landing/headline-chars";
import { LandingButton } from "@/components/landing/landing-button";
import { revealStep } from "@/components/landing/reveal";

/** Where the heading's own characters stop, so the gradient word follows in step. */
const LEAD_CHARS = countChars(HERO.heading.lead);

// The column runs on the 70ms `.stagger` step while the heading types on a 34ms one.
const SUBHEAD_STEP = 16;

const GRID = "/images/landing/hero-grid.webp";

/** Glows sit under the grid and drift on their own clocks. */
const GLOW = "absolute rounded-full opacity-18 will-change-transform md:w-auto";

export function HeroSection() {
  // A CSS background is only found once styles apply; fetch it with the HTML.
  preload(GRID, { as: "image" });
  return (
    <section className="relative isolate -mt-65 overflow-clip md:-mt-95">
      <div aria-hidden="true" className="absolute inset-0">
        <div className="relative mx-auto h-full w-402 md:w-1440">
          <span
            className={`${GLOW} top-400 -left-34 h-90 w-97 animate-glow-a bg-jumpa-primary-600 blur-u-17 md:top-481.5 md:right-[82.5%] md:left-[1.59%] md:h-229.5 md:blur-u-36.75`}
          />
          <span
            className={`${GLOW} top-330 left-310.25 h-119 w-122.5 animate-glow-b bg-jumpa-alt-400 blur-u-19.75 md:top-383 md:right-[4.05%] md:left-[78.1%] md:h-257.5 md:blur-u-42.5`}
          />
        </div>
      </div>

      {/* Tiles at a fixed size past 1440 so the grid never stretches. */}
      <span
        aria-hidden="true"
        style={{ backgroundImage: `url(${GRID})` }}
        className="absolute inset-0 bg-cover bg-center md:bg-[length:calc(1440*var(--spacing))_calc(765.5*var(--spacing))] md:bg-[position:calc(50%+3*var(--spacing))_0] md:bg-repeat-x"
      />

      <div className="relative mx-auto w-402 px-20 pt-111 pb-64 md:w-1440 md:px-0 md:pt-127 md:pb-110">
        {/* Plays at first paint from `animate-*` utilities: the hero never waits for hydration. */}
        <div className="flex flex-col items-center gap-20.75 text-center md:mx-auto md:w-1100 md:gap-26">
          <p className="relative flex animate-drop-in items-center gap-6 rounded-full border-u-1 border-jumpa-lavender-250 bg-jumpa-white px-12 py-6 font-medium font-sans text-jumpa-black text-u-12/13.75 md:gap-8 md:border-jumpa-lavender-200 md:px-16 md:py-11 md:text-u-14/16">
            <Art
              src="/images/landing/badge-dot.svg"
              className="size-6 shrink-0 md:size-8"
            />
            <span className="whitespace-nowrap">
              {HERO.badge.lead}
              <strong className="font-bold">{HERO.badge.strong}</strong>
              {HERO.badge.tail}
            </span>
          </p>

          <h1 className="w-full font-extrabold text-jumpa-black text-u-44/44.75 -tracking-u-0.75 md:text-u-88/92 md:-tracking-u-4.5">
            {/* The split is decorative; this is the sentence a screen reader gets. */}
            <span className="sr-only">
              {HERO.heading.lead}
              {HERO.heading.accent}
            </span>
            <span aria-hidden="true">
              <HeadlineChars text={HERO.heading.lead} />
              {/* One unit: a per-character opacity stops `bg-clip-text` painting. */}
              <span
                style={revealStep(LEAD_CHARS)}
                className="headline-accent inline-block"
              >
                {HERO.heading.accent}
              </span>
            </span>
          </h1>

          <p
            style={revealStep(SUBHEAD_STEP)}
            className="stagger animate-reveal text-jumpa-ink-muted text-u-14/21.75 -tracking-u-0.5 md:w-780 md:text-u-20/31"
          >
            {HERO.subhead}
          </p>

          <div
            style={revealStep(SUBHEAD_STEP + 2)}
            className="stagger flex animate-reveal flex-wrap items-center justify-center gap-10 md:gap-14"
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

          <ul
            style={revealStep(SUBHEAD_STEP + 4)}
            aria-label="Built with"
            className="stagger flex animate-reveal flex-wrap items-center justify-center gap-6 md:mt-24 md:gap-10"
          >
            {HERO.stack.map((item) => (
              <li
                key={item}
                className="rounded-full bg-jumpa-primary-50 px-10 py-4 font-medium text-jumpa-primary-600 text-u-11/16 -tracking-u-0.25 md:px-14 md:py-6 md:text-u-14/20"
              >
                {item}
              </li>
            ))}
          </ul>

          <a
            href={HERO.builtOn.href}
            target="_blank"
            rel="noopener noreferrer"
            style={revealStep(SUBHEAD_STEP + 6)}
            className="tap stagger flex animate-reveal items-center gap-8 rounded-full border-u-1 border-jumpa-lavender-250 bg-jumpa-white px-14 py-8 font-medium text-jumpa-ink-muted text-u-12/16 transition-colors duration-300 hover:border-jumpa-primary-300 md:gap-10 md:border-jumpa-lavender-200 md:px-18 md:py-11 md:text-u-14/20"
          >
            {HERO.builtOn.label}
            {/* QoreChain's official wordmark, from qorechain.io/press. */}
            <Art
              src="/images/landing/qorechain-wordmark.svg"
              className="h-14 w-102.75 md:h-17 md:w-124.75"
            />
            <span className="sr-only">{HERO.builtOn.name}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
