import { Art } from "@/components/landing/art";
import { FAQ } from "@/components/landing/content";
import { FaqAccordion } from "@/components/landing/faq-accordion";
import { LandingButton } from "@/components/landing/landing-button";
import { revealStep } from "@/components/landing/reveal";
import { SectionBadge } from "@/components/landing/section-badge";

const SUPPORT_ICON = "/images/landing/support.svg";

/** Phones stack everything; from `md:` the intro column sits beside the list. */
export function FaqSection() {
  return (
    <section
      id="faq"
      className="scroll-mt-65 overflow-clip bg-jumpa-surface md:scroll-mt-95"
    >
      <div className="relative mx-auto flex w-402 flex-col items-start gap-20 px-20 py-56 md:w-1440 md:flex-row md:justify-between md:gap-0 md:px-104 md:py-108">
        <div className="absolute top-485 -left-329 hidden h-832.5 w-830 items-center justify-center md:flex">
          <Art
            src="/images/landing/faq-decor.svg"
            className="drift h-487.25 w-688.25 flex-none rotate-[45.51deg]"
          />
        </div>

        <div className="relative flex flex-col items-start gap-20 md:w-479 md:gap-30">
          <SectionBadge className="reveal">{FAQ.badge}</SectionBadge>
          <h2
            style={revealStep(1)}
            className="reveal font-medium text-jumpa-ink text-u-32/34.75 -tracking-u-1.25 md:text-u-60/65.25 md:-tracking-u-2.25"
          >
            {FAQ.heading}
          </h2>
          <p
            style={revealStep(2)}
            className="reveal font-medium text-jumpa-black text-u-16/24.75 -tracking-u-0.5 md:w-400 md:text-u-20/31"
          >
            {FAQ.subhead}
          </p>
          <div className="hidden md:mt-40 md:flex md:flex-col md:gap-20">
            <p className="reveal flex items-center gap-8 font-medium text-jumpa-black text-u-20/31 -tracking-u-0.5">
              <Art src={SUPPORT_ICON} className="size-31" />
              {FAQ.support.label}
            </p>
            <LandingButton
              href={FAQ.support.href}
              className="reveal h-54.75 w-177.25 text-u-16/24.75 -tracking-u-0.5"
            >
              {FAQ.support.cta}
            </LandingButton>
          </div>
        </div>

        <FaqAccordion
          items={FAQ.items}
          className="reveal relative w-full md:w-598"
        />

        <div className="reveal relative flex w-full items-center gap-16 rounded-u-24 bg-jumpa-surface-faq px-20 py-24 md:hidden">
          <Art src={SUPPORT_ICON} className="size-31 shrink-0" />
          <p className="flex-1 font-medium text-jumpa-black text-u-14/21.75 -tracking-u-0.5">
            {FAQ.support.label}
          </p>
          <LandingButton
            href={FAQ.support.href}
            className="px-18 py-10.75 text-u-12.25/19.25 -tracking-u-0.25"
          >
            {FAQ.support.cta}
          </LandingButton>
        </div>
      </div>
    </section>
  );
}
