import type { ComponentType, SVGProps } from "react";
import { CalendarDaysIcon } from "@/components/ui/icons/calendar-days";
import { ReceiptAltIcon } from "@/components/ui/icons/receipt-alt";
import type { PlanKind, PlanStatus, PlanView } from "@/lib/chat";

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

/** The words and glyph that change between a savings plan and a payment plan. */
export const PLAN_KIND: Record<
  PlanKind,
  {
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
    done: string;
    next: string;
    total: string;
    run: string;
    kept: string;
  }
> = {
  save: {
    Icon: CalendarDaysIcon,
    done: "saved",
    next: "Next save",
    total: "Saved by this plan",
    run: "save",
    kept: "Saves already made stay in your vault.",
  },
  pay: {
    Icon: ReceiptAltIcon,
    done: "paid",
    next: "Next payment",
    total: "Paid by this plan",
    run: "payment",
    kept: "Payments already made stay with the payee.",
  },
};

export const planKind = (plan: Pick<PlanView, "kind">) =>
  PLAN_KIND[plan.kind ?? "save"];
