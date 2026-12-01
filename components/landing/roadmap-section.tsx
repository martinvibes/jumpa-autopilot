import { ROADMAP } from "@/components/landing/content";
import { revealStep } from "@/components/landing/reveal";
import { SectionBadge } from "@/components/landing/section-badge";

/** What is not built yet, labelled as such on every card. */
export function RoadmapSection() {
  return (
    <section aria-labelledby="roadmap-heading">
      <div className="relative mx-auto w-402 px-20 py-56 md:w-1440 md:px-107 md:py-100">
        <SectionBadge className="reveal">{ROADMAP.badge}</SectionBadge>
        <h2
          id="roadmap-heading"
          style={revealStep(1)}
          className="reveal mt-20 font-semibold text-jumpa-ink text-u-32/37.25 -tracking-u-1.75 md:mt-30 md:text-u-56/62 md:-tracking-u-3"
        >
          {ROADMAP.heading}
        </h2>
        <ul className="mt-30 grid gap-12 md:mt-56 md:grid-cols-3 md:gap-22">
          {ROADMAP.items.map((item, i) => (
            <li
              key={item.title}
              style={revealStep(i + 2)}
              className="reveal rounded-u-24 border-u-1 border-jumpa-primary-100 border-dashed bg-jumpa-surface p-22 md:rounded-u-30 md:p-34"
            >
              <span className="inline-flex rounded-full bg-jumpa-neutral-95 px-10 py-3 font-medium text-jumpa-neutral-450 text-u-11/15 md:px-12 md:py-4 md:text-u-13/18">
                {ROADMAP.tag}
              </span>
              <h3 className="mt-14 font-semibold text-jumpa-ink text-u-20/25 -tracking-u-0.75 md:mt-22 md:text-u-26/31 md:-tracking-u-1">
                {item.title}
              </h3>
              <p className="mt-8 text-jumpa-ink-muted text-u-14/20 -tracking-u-0.25 md:mt-12 md:text-u-16/23">
                {item.body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
