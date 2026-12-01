import type { CSSProperties } from "react";
import { FEATURES, type Feature } from "@/components/landing/content";
import { FeatureVisual } from "@/components/landing/feature-visuals";
import { revealStep } from "@/components/landing/reveal";
import { SectionBadge } from "@/components/landing/section-badge";
import { SnapCarousel } from "@/components/landing/snap-carousel";
import { cn } from "@/lib/cn";

const PILL =
  "inline-flex h-30 items-center whitespace-nowrap rounded-full bg-jumpa-primary-600 px-14 font-semibold text-jumpa-alt-400 text-u-12.5/18";

/** One card in its own 394-unit frame, so phones and the desktop grid share every number. */
function FeatureCard({
  feature,
  slide = false,
  className,
  style,
}: {
  feature: Feature;
  slide?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <article
      style={style}
      className={cn(
        "frame-394 isolate overflow-clip rounded-u-34 bg-jumpa-surface text-jumpa-ink",
        className,
      )}
    >
      <div className="relative h-480 p-34">
        <FeatureVisual id={feature.id} slide={slide} />
        <p className={PILL}>{feature.pill}</p>
        <h3 className="mt-22 font-semibold text-u-28/31 -tracking-u-1.25">
          {feature.title}
        </h3>
        <p className="mt-10 text-u-16/22.5 -tracking-u-0.25 opacity-85">
          {feature.body}
        </p>
      </div>
    </article>
  );
}

export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-65 md:scroll-mt-95">
      <div className="relative mx-auto w-402 pt-56 pb-40 md:w-1440 md:px-106 md:pt-99 md:pb-90">
        <div className="px-20 md:px-0">
          <SectionBadge className="reveal">{FEATURES.badge}</SectionBadge>
          <h2
            style={revealStep(1)}
            className="reveal mt-20 font-semibold text-jumpa-ink text-u-32/37.25 -tracking-u-1.75 md:mt-30 md:w-897 md:text-u-60/70 md:-tracking-u-3.25"
          >
            {FEATURES.heading}
          </h2>
        </div>

        <div className="mt-70 hidden grid-cols-3 gap-x-23 gap-y-22 md:grid">
          {FEATURES.cards.map((feature, i) => (
            <FeatureCard
              key={feature.id}
              feature={feature}
              style={revealStep(i + 2)}
              className="reveal"
            />
          ))}
        </div>

        <SnapCarousel
          label={FEATURES.badge}
          count={FEATURES.cards.length}
          className="reveal mt-30 md:hidden"
          trackClassName="scroll-px-20 gap-20 px-20"
        >
          {FEATURES.cards.map((feature) => (
            <FeatureCard
              key={feature.id}
              feature={feature}
              slide
              className="w-362 shrink-0 snap-start"
            />
          ))}
        </SnapCarousel>
      </div>
    </section>
  );
}
