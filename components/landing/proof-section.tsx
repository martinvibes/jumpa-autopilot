import { PROOF } from "@/components/landing/content";
import { PROOF_ITEMS, type ProofStatus } from "@/components/landing/proof";
import { revealStep } from "@/components/landing/reveal";
import { SectionBadge } from "@/components/landing/section-badge";
import { StatusPill } from "@/components/landing/status-pill";
import { ArrowUpRightIcon } from "@/components/ui/icons/arrow-up-right";

const LABEL: Record<ProofStatus, string> = {
  allowed: "Allowed by chain",
  refused: "Refused by chain",
  signed: "Signed and linked",
  contract: "Contract",
};

/** Long hashes read as their ends, the way the app shows them. */
function shortId(id: string) {
  return `${id.slice(0, 8)}…${id.slice(-6)}`;
}

/** Real testnet transactions from the demo run, each linked to the explorer. */
export function ProofSection() {
  return (
    <section
      id="proof"
      className="scroll-mt-65 bg-jumpa-surface-faq md:scroll-mt-95"
    >
      <div className="relative mx-auto w-402 px-20 py-56 md:flex md:w-1440 md:justify-between md:px-107 md:py-100">
        <div className="md:w-420">
          <SectionBadge className="reveal">{PROOF.badge}</SectionBadge>
          <h2
            style={revealStep(1)}
            className="reveal mt-20 font-semibold text-jumpa-ink text-u-32/37.25 -tracking-u-1.75 md:mt-30 md:text-u-56/62 md:-tracking-u-3"
          >
            {PROOF.heading}
          </h2>
          <p
            style={revealStep(2)}
            className="reveal mt-16 font-medium text-jumpa-black text-u-14/21.75 -tracking-u-0.5 md:mt-24 md:text-u-18/28"
          >
            {PROOF.subhead}
          </p>
        </div>

        <ul className="mt-30 flex flex-col gap-10 md:mt-0 md:w-700 md:gap-14">
          {PROOF_ITEMS.map((item, i) => (
            <li key={item.id} style={revealStep(i + 1)} className="reveal">
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="tap group flex items-center gap-14 rounded-u-20 bg-jumpa-white px-16 py-14 active:scale-[0.99] md:gap-20 md:px-24 md:py-20"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-10 gap-y-6">
                    <span className="font-semibold text-jumpa-black text-u-14/20 md:text-u-18/24">
                      {item.title}
                    </span>
                    <StatusPill
                      tone={item.status}
                      className="px-8 py-2 text-u-10/14 md:px-10 md:py-3 md:text-u-12/16"
                    >
                      {LABEL[item.status]}
                    </StatusPill>
                  </span>
                  {item.detail ? (
                    <span className="mt-4 block text-jumpa-neutral-500 text-u-12/17 md:mt-6 md:text-u-14/20">
                      {item.detail}
                    </span>
                  ) : null}
                  <span className="mt-6 block font-mono text-jumpa-primary-600 text-u-11/16 md:text-u-13/18">
                    {shortId(item.id)}
                  </span>
                </span>
                <span className="flex size-32 shrink-0 items-center justify-center rounded-full bg-jumpa-primary-50 text-jumpa-primary-600 transition-colors duration-300 group-hover:bg-jumpa-primary-600 group-hover:text-jumpa-white md:size-40">
                  <ArrowUpRightIcon className="size-16 md:size-20" />
                  <span className="sr-only">Open on the explorer</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
