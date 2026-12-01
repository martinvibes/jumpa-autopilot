import { HOW_IT_WORKS } from "@/components/landing/content";
import { HowItWorksSteps } from "@/components/landing/how-it-works-steps";
import { PhoneShot } from "@/components/landing/phone-shot";
import { revealStep } from "@/components/landing/reveal";
import { SectionBadge } from "@/components/landing/section-badge";
import { SnapCarousel } from "@/components/landing/snap-carousel";

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="scroll-mt-65 md:scroll-mt-95">
      <div className="relative mx-auto w-402 pt-56 pb-40 md:w-1440 md:px-107 md:pt-64 md:pb-100">
        <div className="px-20 md:flex md:items-end md:justify-between md:px-0">
          <div>
            <SectionBadge className="reveal">{HOW_IT_WORKS.badge}</SectionBadge>
            <h2
              style={revealStep(1)}
              className="reveal mt-20 font-semibold text-jumpa-black text-u-32/32.5 -tracking-u-1.75 md:mt-30 md:w-560 md:text-u-60/61 md:-tracking-u-3.25"
            >
              {HOW_IT_WORKS.heading}
            </h2>
          </div>
          <p
            style={revealStep(2)}
            className="reveal mt-16 font-medium text-jumpa-black text-u-14/21.75 -tracking-u-0.5 md:mt-0 md:w-330 md:pb-8 md:text-u-20/31"
          >
            {HOW_IT_WORKS.subhead}
          </p>
        </div>

        <div className="hidden md:block">
          <HowItWorksSteps />
        </div>

        <SnapCarousel
          label={HOW_IT_WORKS.badge}
          count={HOW_IT_WORKS.steps.length}
          className="mt-30 md:hidden"
          trackClassName="scroll-px-20 gap-24 px-20"
        >
          {HOW_IT_WORKS.steps.map((step, i) => (
            <article
              key={step.title}
              className="w-362 shrink-0 snap-start text-jumpa-black"
            >
              <div className="min-h-130 pt-6">
                <p className="font-semibold text-jumpa-primary-600 text-u-12/16">
                  Step {i + 1}
                </p>
                <h3 className="mt-6 font-bold text-u-22/24 -tracking-u-1">
                  {step.title}
                </h3>
                <p className="mt-8 text-u-14/19.25 -tracking-u-0.25">
                  {step.body}
                </p>
              </div>
              <div className="relative mt-16 h-520 overflow-clip rounded-u-33.75 bg-jumpa-surface-alt">
                <span
                  aria-hidden="true"
                  className="absolute top-410 right-[-6.69%] left-[-3.59%] h-150 rounded-full bg-jumpa-primary-50 opacity-28 blur-u-29"
                />
                <PhoneShot
                  src={step.image.src}
                  alt={step.image.alt}
                  sizes="(min-width: 768px) 1px, 60vw"
                  slide
                  className="absolute top-26 left-1/2 h-468 w-216 -translate-x-1/2"
                />
              </div>
            </article>
          ))}
        </SnapCarousel>
      </div>
    </section>
  );
}
