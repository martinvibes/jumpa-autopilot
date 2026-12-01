import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/ui/icons/arrow-up-right";
import { shorten } from "@/lib/format";
import { chatWith } from "@/lib/routes";

/** What AutoPay lets the agent do, and the contract that enforces it. */
export function AutopayPanel({
  on,
  capQor,
  contract,
  explorer,
}: {
  /** The agent's key is linked and live. */
  on: boolean;
  capQor?: string;
  contract?: string;
  explorer?: string;
}) {
  return (
    <section className="flex flex-col gap-2.5 rounded-surface bg-jumpa-primary-950 px-5 py-4.5">
      <span className="text-xs leading-4 text-jumpa-primary-100">AutoPay</span>
      <p className="text-sm leading-5 font-medium text-jumpa-white">
        {on
          ? `Your agent can pay only the payees below: never more than each one's max, and never more than ${capQor} QOR at a time.`
          : "Your agent is off. Link it with a signed rule and it can pay the payees below, each up to its own max."}
      </p>
      {on ? null : (
        <Link
          href={chatWith("Pay my bills for me")}
          className="tap self-start text-xs leading-4 font-semibold text-jumpa-alt-400 active:scale-95"
        >
          Set up a rule in chat
        </Link>
      )}
      {contract && explorer ? (
        <a
          href={explorer}
          target="_blank"
          rel="noreferrer"
          className="tap flex items-center gap-1 self-start text-caption leading-3.5 font-medium text-jumpa-alt-400 active:scale-95"
        >
          Contract {shorten(contract, 6, 4)}
          <ArrowUpRightIcon className="size-3.5" />
        </a>
      ) : null}
    </section>
  );
}
