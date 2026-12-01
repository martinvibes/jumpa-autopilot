import type { PlanStatus, PlanView } from "@/lib/chat";

/** Lime is the app's "done", purple "working", grey "resting", red "ended early". */
export const PLAN_STATUS: Record<
  PlanStatus,
  { label: string; pill: string; tile: string }
> = {
  running: {
    label: "Running",
    pill: "bg-jumpa-primary-100 text-jumpa-primary-600",
    tile: "bg-jumpa-primary-950 text-jumpa-alt-400",
  },
  paused: {
    label: "Paused",
    pill: "bg-jumpa-neutral-100 text-jumpa-neutral-600",
    tile: "bg-jumpa-neutral-100 text-jumpa-neutral-500",
  },
  stopped: {
    label: "Ended",
    pill: "bg-jumpa-danger-50 text-jumpa-danger",
    tile: "bg-jumpa-neutral-100 text-jumpa-neutral-500",
  },
  completed: {
    label: "Goal reached",
    pill: "bg-jumpa-alt-200 text-jumpa-primary-900",
    tile: "bg-jumpa-alt-400 text-jumpa-primary-950",
  },
};

const ORDER: PlanStatus[] = ["running", "paused", "completed", "stopped"];

/** Working plans first, newest first within each. */
export const sortPlans = (plans: PlanView[]) =>
  [...plans].sort(
    (a, b) =>
      ORDER.indexOf(a.status) - ORDER.indexOf(b.status) ||
      b.createdAt.localeCompare(a.createdAt),
  );

/** "0.5 QOR every day", or "1 QOR to Rent every month" for a pay plan. */
export const cadence = (
  plan: Pick<PlanView, "amountQor" | "every" | "kind" | "payee">,
) =>
  plan.kind === "pay" && plan.payee
    ? `${plan.amountQor} QOR to ${plan.payee.name} ${plan.every}`
    : `${plan.amountQor} QOR ${plan.every}`;

export const percent = (plan: PlanView) =>
  Math.round((plan.progress ?? 0) * 100);

/** Frequency choices in the New plan sheet; minutes are there for the testnet demo. */
export const FREQUENCIES = [
  { label: "Every minute", seconds: 60 },
  { label: "Hourly", seconds: 3_600 },
  { label: "Daily", seconds: 86_400 },
  { label: "Weekly", seconds: 604_800 },
  { label: "Monthly", seconds: 2_592_000 },
] as const;
