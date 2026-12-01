import type { ComponentType, SVGProps } from "react";
import { MoneyInsertIcon } from "@/components/ui/icons/money-insert";
import { ShieldCheckOutlineIcon } from "@/components/ui/icons/shield-check-outline";
import { WalletIcon } from "@/components/ui/icons/wallet";
import type {
  AutomationKind,
  AutomationStatus,
  AutomationView,
} from "@/lib/chat";

/** The three templates the New trigger sheet offers, in its order. */
export const TEMPLATES: {
  kind: AutomationKind;
  title: string;
  caption: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** What the saver reads on the detail sheet's "Watches" line. */
  watches: string;
}[] = [
  {
    kind: "sweep",
    title: "Payday sweep",
    caption: "Save a share of every transfer that comes in",
    Icon: MoneyInsertIcon,
    watches: "Every transfer into your wallet",
  },
  {
    kind: "floor",
    title: "Keep a floor",
    caption: "Keep a set amount in your wallet, save the rest",
    Icon: WalletIcon,
    watches: "Your wallet, every 5 minutes",
  },
  {
    kind: "safety",
    title: "Safety stop",
    caption: "Pause every plan if your wallet runs low",
    Icon: ShieldCheckOutlineIcon,
    watches: "Your wallet, every minute",
  },
];

export const template = (kind: AutomationKind) =>
  TEMPLATES.find((t) => t.kind === kind) ?? TEMPLATES[0];

/** Purple "working", grey "resting", red "ended"; the same tones as plans. */
export const TRIGGER_STATUS: Record<
  AutomationStatus,
  { label: string; pill: string; tile: string }
> = {
  running: {
    label: "On",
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
};

const ORDER: AutomationStatus[] = ["running", "paused", "stopped"];

/** Working triggers first, newest first within each. */
export const sortAutomations = (list: AutomationView[]) =>
  [...list].sort(
    (a, b) =>
      ORDER.indexOf(a.status) - ORDER.indexOf(b.status) ||
      b.createdAt.localeCompare(a.createdAt),
  );

/** Open triggers block a second one of the same kind. */
export const isOpen = (a: AutomationView) =>
  a.status === "running" || a.status === "paused";

/** Sweeps and floors save; the safety stop only pauses plans. */
export const saves = (a: Pick<AutomationView, "kind">) => a.kind !== "safety";

/** The trigger's terms in a few words, for a fact row. */
export const brief = (
  a: Pick<AutomationView, "kind" | "percent" | "floorQor" | "belowQor">,
) =>
  a.kind === "sweep"
    ? `${a.percent}% of each transfer in`
    : a.kind === "floor"
      ? `Keep ${a.floorQor} QOR, save the rest`
      : `Pause plans under ${a.belowQor} QOR`;
