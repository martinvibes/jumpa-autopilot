import Link from "next/link";
import {
  CardRule,
  CardStatusPill,
  CardTitle,
  ChatCard,
} from "@/components/chat/chat-card";
import {
  cadence,
  PLAN_STATUS,
  percent,
  sortPlans,
} from "@/components/plans/plan-meta";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { PlanView } from "@/lib/chat";

/** The saver's plans as the chat lists them; a single plan after pausing, resuming or ending it. */
export function PlansCard({ plans: raw }: { plans: PlanView[] }) {
  const plans = sortPlans(raw);
  const running = plans.filter((plan) => plan.status === "running").length;
  return (
    <ChatCard>
      <CardTitle
        title={plans.length === 1 ? plans[0].name : "Your savings plans"}
      >
        <CardStatusPill
          status={
            plans.length === 1
              ? {
                  label: PLAN_STATUS[plans[0].status].label,
                  tone: plans[0].status === "stopped" ? "failed" : "done",
                }
              : { label: `${running} running`, tone: "done" }
          }
        />
      </CardTitle>
      <CardRule />
      <ul className="flex flex-col gap-3.5 px-2.5">
        {plans.map((plan) => (
          <li key={plan.id} className="flex flex-col gap-1.5">
            <span className="flex items-center justify-between gap-3 text-note leading-5">
              <span className="min-w-0 truncate font-medium text-jumpa-black">
                {plans.length === 1 ? cadence(plan) : plan.name}
              </span>
              <span className="shrink-0 font-medium text-jumpa-black">
                {plan.savedQor}
                {plan.goalQor ? ` / ${plan.goalQor}` : ""} QOR
              </span>
            </span>
            <span className="flex items-center justify-between gap-3 text-caption leading-3.5 text-jumpa-black/50">
              <span className="min-w-0 truncate">
                {plans.length === 1
                  ? (plan.pausedReason ?? `${plan.runs} runs so far`)
                  : `${PLAN_STATUS[plan.status].label} · ${cadence(plan)}`}
              </span>
              {plan.goalQor ? (
                <span className="shrink-0">{percent(plan)}%</span>
              ) : null}
            </span>
            {plan.goalQor ? (
              <ProgressBar
                value={percent(plan)}
                tone={
                  plan.status === "running"
                    ? "plain"
                    : plan.status === "completed"
                      ? "done"
                      : "muted"
                }
              />
            ) : null}
          </li>
        ))}
      </ul>
      <Link
        prefetch
        href="/rules"
        className="tap mx-2.5 mt-1 self-start text-caption leading-4 font-semibold text-jumpa-primary-600 active:scale-95"
      >
        Manage plans
      </Link>
    </ChatCard>
  );
}
