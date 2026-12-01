import { CalendarDaysIcon } from "@/components/ui/icons/calendar-days";
import { CheckIcon } from "@/components/ui/icons/check";
import { ChevronRightIcon } from "@/components/ui/icons/chevron-right";
import { LocalTime } from "@/components/ui/local-time";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { PlanView } from "@/lib/chat";
import { cadence, PLAN_STATUS, percent } from "./plan-meta";

/** One plan in the list: what it saves, how far along, and when it runs next. */
export function PlanTile({
  plan,
  onOpen,
}: {
  plan: PlanView;
  onOpen: () => void;
}) {
  const status = PLAN_STATUS[plan.status];
  const done = plan.status === "completed";
  const Icon = done ? CheckIcon : CalendarDaysIcon;

  return (
    // inset-ring, not border: the card keeps the same box whatever its stroke.
    <button
      type="button"
      onClick={onOpen}
      className="tap flex w-full flex-col gap-4 rounded-surface bg-jumpa-neutral-50 p-4 text-left inset-ring-1 inset-ring-jumpa-neutral-100 active:scale-[0.99]"
    >
      <span className="flex items-center gap-3">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-panel ${status.tile}`}
        >
          <Icon className="size-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-sm leading-4 font-semibold text-jumpa-black">
            {plan.name}
          </span>
          <span className="flex items-center gap-2">
            <span
              className={`shrink-0 rounded-pill px-2 py-0.5 text-2xs leading-3 font-semibold ${status.pill}`}
            >
              {status.label}
            </span>
            <span className="truncate text-caption leading-3.5 text-jumpa-neutral-500">
              {cadence(plan)}
            </span>
          </span>
        </span>
        <ChevronRightIcon className="size-5 shrink-0 text-jumpa-neutral-300" />
      </span>

      <span className="flex flex-col gap-2">
        <span className="flex items-baseline gap-1 whitespace-nowrap">
          <span className="text-base leading-5 font-semibold text-jumpa-black">
            {plan.savedQor} QOR
          </span>
          <span className="min-w-0 truncate text-xs leading-4 text-jumpa-neutral-500">
            {plan.goalQor ? `of ${plan.goalQor} QOR` : "saved"}
          </span>
        </span>
        {plan.goalQor ? (
          <ProgressBar
            value={percent(plan)}
            tone={done ? "done" : plan.status === "running" ? "plain" : "muted"}
          />
        ) : null}
        <span className="flex items-center justify-between gap-3 text-caption leading-3.5">
          <span className="min-w-0 truncate font-medium text-jumpa-neutral-500">
            {plan.status === "running" ? (
              <>
                Next save <LocalTime at={plan.nextAt} />
              </>
            ) : (
              (plan.pausedReason ?? status.label)
            )}
          </span>
          <span className="shrink-0 font-semibold text-jumpa-primary-600">
            {plan.goalQor
              ? `${percent(plan)}%`
              : plan.runs === 1
                ? "1 run"
                : `${plan.runs} runs`}
          </span>
        </span>
      </span>
    </button>
  );
}
