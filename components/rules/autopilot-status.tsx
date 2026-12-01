import Link from "next/link";
import { ChevronRightIcon } from "@/components/ui/icons/chevron-right";
import { ShieldCheckIcon } from "@/components/ui/icons/shield-check";
import { ShieldCheckOutlineIcon } from "@/components/ui/icons/shield-check-outline";
import { cn } from "@/lib/cn";
import { timeLeft } from "@/lib/format";
import type { AgentState, RuleStatus } from "@/lib/overview";
import { chatWith } from "@/lib/routes";

const HEADLINE: Record<AgentState, string> = {
  on: "Autopilot is on",
  revoked: "Autopilot is off",
  expired: "Autopilot has ended",
  off: "Autopilot is off",
  unknown: "Checking the chain…",
};

const PILL: Record<AgentState, { label: string; tone: string }> = {
  on: {
    label: "Enforced on chain",
    tone: "bg-jumpa-success-50 text-jumpa-success-700",
  },
  revoked: { label: "Revoked", tone: "bg-jumpa-rose-50 text-jumpa-rose-500" },
  expired: {
    label: "Expired",
    tone: "bg-jumpa-warning-50 text-jumpa-warning",
  },
  off: { label: "No rule", tone: "bg-jumpa-neutral-95 text-jumpa-neutral-500" },
  unknown: {
    label: "Unreachable",
    tone: "bg-jumpa-warning-50 text-jumpa-warning",
  },
};

/** What the chain lets the agent do right now, and how much of today's cap is used. */
export function AutopilotStatus({
  rule,
  link = true,
}: {
  rule: RuleStatus;
  /** Off on the rules screen itself, where the card is the page's head. */
  link?: boolean;
}) {
  const on = rule.state === "on";
  const pill = PILL[rule.state];
  const Glyph = on ? ShieldCheckIcon : ShieldCheckOutlineIcon;

  const body = (
    <>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full",
            on
              ? "bg-jumpa-primary-600 text-jumpa-alt-400"
              : "bg-jumpa-neutral-95 text-jumpa-neutral-450",
          )}
        >
          <Glyph className="size-5.5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm leading-4 font-semibold text-jumpa-black">
            {HEADLINE[rule.state]}
          </span>
          <span
            className={cn(
              "w-fit rounded-pill px-2 py-0.5 text-2xs leading-3 font-semibold",
              pill.tone,
            )}
          >
            {pill.label}
          </span>
        </span>
        {link ? (
          <ChevronRightIcon className="size-5 shrink-0 text-jumpa-black" />
        ) : null}
      </div>

      {on ? (
        <>
          <p className="text-xs leading-4.5 text-jumpa-neutral-500">
            Up to{" "}
            <strong className="font-semibold text-jumpa-black">
              {rule.perSaveCapQor} QOR
            </strong>{" "}
            {paysPayees(rule) ? "a save or payment" : "a save"} and{" "}
            <strong className="font-semibold text-jumpa-black">
              {rule.dailyCapQor} QOR
            </strong>{" "}
            a day,{" "}
            {paysPayees(rule)
              ? "into your vault or to payees you approved only."
              : "into your vault only."}
          </p>
          <DailyMeter rule={rule} />
        </>
      ) : (
        <p className="text-xs leading-4.5 text-jumpa-neutral-500">
          {rule.state === "unknown"
            ? "The testnet did not answer. Refresh in a moment."
            : "Tell the agent what to save and sign the rule. The chain holds it to your limits."}
        </p>
      )}
    </>
  );

  const surface =
    "flex flex-col gap-3 rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-5 py-4.5";

  if (!link) return <section className={surface}>{body}</section>;
  return (
    <Link
      prefetch
      href={on ? "/rules" : chatWith("Help me set up a savings rule")}
      className={cn(surface, "tap active:scale-[0.99]")}
    >
      {body}
    </Link>
  );
}

/** The rule also lets the agent call pay() on AutoPay. */
const paysPayees = (rule: RuleStatus) =>
  rule.allowedCalls.some((call) => call.fn === "pay()");

/** Today's saves and payments against the daily cap; the bar fills as the cap is used. */
export function DailyMeter({ rule }: { rule: RuleStatus }) {
  const percent = Math.round(rule.dailyUsed * 100);
  return (
    <div className="flex flex-col gap-1.5">
      <div
        role="progressbar"
        aria-label="Daily cap used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 overflow-hidden rounded-pill bg-jumpa-primary-50"
      >
        <div
          style={{ width: `${Math.max(percent, rule.dailyUsed > 0 ? 4 : 0)}%` }}
          className="h-full rounded-pill bg-jumpa-primary-600 transition-[width] duration-700 ease-jumpa"
        />
      </div>
      <div className="flex justify-between text-2xs leading-3 font-medium text-jumpa-neutral-450">
        <span>
          <span className="text-jumpa-black">{rule.spentTodayQor}</span> of{" "}
          {rule.dailyCapQor} QOR {paysPayees(rule) ? "used" : "saved"} today
        </span>
        {rule.expiresAt ? (
          <span>Ends in {timeLeft(rule.expiresAt)}</span>
        ) : null}
      </div>
    </div>
  );
}
