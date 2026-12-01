import Link from "next/link";
import { CornerUpRightIcon } from "@/components/ui/icons/corner-up-right";
import { ShieldCheckIcon } from "@/components/ui/icons/shield-check";
import { timeLeft } from "@/lib/format";
import type { RuleStatus } from "@/lib/overview";

function copyFor(rule: RuleStatus): { title: string; line: string } {
  switch (rule.state) {
    case "on":
      return {
        title: "Autopilot is on",
        line: `Up to ${rule.perSaveCapQor} QOR a save or payment and ${rule.dailyCapQor} QOR a day, enforced on chain${rule.expiresAt ? ` · ${timeLeft(rule.expiresAt)} left` : ""}.`,
      };
    case "revoked":
      return {
        title: "Autopilot is revoked",
        line: "The agent key can no longer act. Sign a new rule to start again.",
      };
    case "expired":
      return {
        title: "Autopilot's key has expired",
        line: "Sign a new rule and the agent can save for you again.",
      };
    case "off":
      return {
        title: "Autopilot is off",
        line: "Sign a rule in chat and the chain holds the agent to it.",
      };
    default:
      return {
        title: "Autopilot status",
        line: "Couldn't reach the chain just now. Open Rules to check again.",
      };
  }
}

/** Jumpa's KYC card, carrying the agent's status instead; opens Rules. */
export function AutopilotCard({ rule }: { rule: RuleStatus }) {
  const { title, line } = copyFor(rule);
  return (
    <Link
      prefetch={false}
      href="/rules"
      className="flex h-20 items-center gap-2.5 rounded-xl border-[1.5px] border-jumpa-primary-50 bg-jumpa-neutral-50 px-3.5 tap active:scale-[0.99]"
    >
      <ShieldCheckIcon className="size-10 shrink-0 text-jumpa-primary-600" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-xs font-semibold tracking-jumpa-tight text-jumpa-primary-950">
          {title}
        </span>
        <span className="text-caption leading-3.5 font-medium tracking-jumpa-tight text-jumpa-neutral-300">
          {line}
        </span>
      </span>
      <CornerUpRightIcon className="size-6 shrink-0 text-jumpa-primary-950" />
    </Link>
  );
}
