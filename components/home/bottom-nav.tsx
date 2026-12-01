"use client";

import { usePathname } from "next/navigation";
import { CircleUserIcon } from "@/components/ui/icons/circle-user";
import { CircleUserSolidIcon } from "@/components/ui/icons/circle-user-solid";
import { HouseLineIcon } from "@/components/ui/icons/house-line";
import { HouseLineOutlineIcon } from "@/components/ui/icons/house-line-outline";
import { ReceiptAltIcon } from "@/components/ui/icons/receipt-alt";
import { ReceiptAltSolidIcon } from "@/components/ui/icons/receipt-alt-solid";
import { ShieldCheckIcon } from "@/components/ui/icons/shield-check";
import { ShieldCheckOutlineIcon } from "@/components/ui/icons/shield-check-outline";
import { type NavTab, TabBar } from "./tab-bar";

const TABS: NavTab[] = [
  {
    label: "Home",
    width: "w-13.25",
    href: "/home",
    Icon: HouseLineOutlineIcon,
    ActiveIcon: HouseLineIcon,
  },
  {
    label: "Rules",
    width: "w-13.25",
    href: "/rules",
    Icon: ShieldCheckOutlineIcon,
    ActiveIcon: ShieldCheckIcon,
  },
  {
    label: "Activity",
    width: "w-13.25",
    href: "/activity",
    Icon: ReceiptAltIcon,
    ActiveIcon: ReceiptAltSolidIcon,
  },
  {
    label: "Me",
    width: "w-12.25",
    href: "/profile",
    Icon: CircleUserIcon,
    ActiveIcon: CircleUserSolidIcon,
  },
];

const TAB_ROOTS = new Set(TABS.map((tab) => tab.href));

/** The app's tab bar, shown on the tab roots only; chat opens full screen above it. */
export function BottomNav() {
  const pathname = usePathname();
  if (!TAB_ROOTS.has(pathname)) return null;
  return <TabBar tabs={TABS} current={pathname} chatHref="/home/chat" />;
}
