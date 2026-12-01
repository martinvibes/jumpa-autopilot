import type { ComponentType, SVGProps } from "react";
import { BankIcon } from "@/components/ui/icons/bank";
import { ChevronRightIcon } from "@/components/ui/icons/chevron-right";
import { CoinFrontIcon } from "@/components/ui/icons/coin-front";

export type ReceiveOptionId = "crypto" | "fiat";

export type ReceiveOption = {
  id: ReceiveOptionId;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  href: string;
  soon?: boolean;
};

/** The ways money comes in. Naira deposits arrive with Jumpa's rails. */
export const RECEIVE_OPTIONS: ReceiveOption[] = [
  {
    id: "crypto",
    Icon: CoinFrontIcon,
    title: "Deposit QOR",
    href: "/receive",
  },
  {
    id: "fiat",
    Icon: BankIcon,
    title: "Deposit Naira",
    href: "/receive",
    soon: true,
  },
];

/** Row shell; the picked mark is an inset ring, so selecting costs no layout. */
export const RECEIVE_ROW =
  "tap flex w-full items-center justify-between gap-2 rounded-lg px-3 py-4 active:scale-[0.99]";
export const RECEIVE_ROW_RESTING = "bg-jumpa-neutral-50";
export const RECEIVE_ROW_PICKED =
  "bg-jumpa-primary-100 inset-ring-1 inset-ring-jumpa-primary-600";

export function ReceiveOptionBody({
  option: { Icon, title },
}: {
  option: ReceiveOption;
}) {
  return (
    <>
      <span className="flex items-center gap-2">
        <Icon className="size-6 shrink-0 text-jumpa-primary-600" />
        <span className="text-sm font-medium text-jumpa-black">{title}</span>
      </span>
      <ChevronRightIcon className="size-6 shrink-0 text-jumpa-black" />
    </>
  );
}
