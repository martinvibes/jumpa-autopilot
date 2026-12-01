import type { ComponentType, SVGProps } from "react";
import { ArrowDownRightAltIcon } from "@/components/ui/icons/arrow-down-right-alt";
import { ArrowsExchangeIcon } from "@/components/ui/icons/arrows-exchange";
import { CalendarDaysIcon } from "@/components/ui/icons/calendar-days";
import { CreditCardNavIcon } from "@/components/ui/icons/credit-card-nav";
import { MoneyBillIcon } from "@/components/ui/icons/money-bill";
import { NairaSignIcon } from "@/components/ui/icons/naira-sign";
import { ReceiptAltIcon } from "@/components/ui/icons/receipt-alt";
import { SlidersIcon } from "@/components/ui/icons/sliders";
import { WalletPlusIcon } from "@/components/ui/icons/wallet-plus";
import { chatWith, NEW_PLAN } from "@/lib/routes";

export type AppAction = {
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Sizes the glyph inside its 44px disc, as the design draws each one. */
  iconSize: string;
  /** A route, or the chooser sheet the tile raises instead. */
  to: { href: string } | { sheet: "send" | "receive" };
  /** Mutes the tile and tags it "Soon" — drop it to go live. */
  soon?: boolean;
  /** Mirrors the glyph vertically (Send reuses Deposit's arrow). */
  flip?: boolean;
};

const ACTIONS = {
  saveNow: {
    label: "Save now",
    Icon: WalletPlusIcon,
    iconSize: "size-5.5",
    to: { href: chatWith("Save 0.5 QOR now") },
  },
  schedule: {
    label: "New plan",
    Icon: CalendarDaysIcon,
    iconSize: "size-5.5",
    to: { href: NEW_PLAN },
  },
  rules: {
    label: "Rules",
    Icon: SlidersIcon,
    iconSize: "size-5.5",
    to: { href: "/rules" },
  },
  activity: {
    label: "Activity",
    Icon: ReceiptAltIcon,
    iconSize: "size-5.5",
    to: { href: "/activity" },
  },
  send: {
    label: "Send",
    Icon: ArrowDownRightAltIcon,
    iconSize: "size-5.5",
    to: { href: "/send" },
    flip: true,
  },
  bills: {
    label: "Pay bills",
    Icon: MoneyBillIcon,
    iconSize: "size-5.5",
    to: { href: "/bills" },
  },
  swap: {
    label: "Swap",
    Icon: ArrowsExchangeIcon,
    iconSize: "size-5.5",
    to: { href: "/home" },
    soon: true,
  },
  naira: {
    label: "Naira savings",
    Icon: NairaSignIcon,
    iconSize: "size-5.5",
    to: { href: "/home" },
    soon: true,
  },
  cards: {
    label: "Cards",
    Icon: CreditCardNavIcon,
    iconSize: "size-5.5",
    to: { href: "/home" },
    soon: true,
  },
} satisfies Record<string, AppAction>;

export type AppActionId = keyof typeof ACTIONS;

/** Every shortcut in the app, defined once; Home picks from here. */
export const APP_ACTIONS: Record<AppActionId, AppAction> = ACTIONS;
