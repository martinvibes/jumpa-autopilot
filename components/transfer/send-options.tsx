import type { ComponentType, SVGProps } from "react";
import { OptionRow } from "@/components/transfer/option-row";
import { ArrowUpRightIcon } from "@/components/ui/icons/arrow-up-right";
import { CircleInformationIcon } from "@/components/ui/icons/circle-information";
import { UsersIcon } from "@/components/ui/icons/users";

export type SendOption = {
  id: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  caption: string;
  href: string;
  soon?: boolean;
};

/** The ways out of the wallet. Only a QoreChain address is live on testnet. */
export const SEND_OPTIONS: SendOption[] = [
  {
    id: "address",
    Icon: CircleInformationIcon,
    title: "Paste address",
    caption: "Any QoreChain wallet, qor1 or 0x",
    href: "/send",
  },
  {
    id: "jumpa",
    Icon: UsersIcon,
    title: "Send to Jumpa user",
    caption: "Email or Jumpa ID",
    href: "/send",
    soon: true,
  },
  {
    id: "bank",
    Icon: ArrowUpRightIcon,
    title: "Via Bank Transfer",
    caption: "Send directly to bank",
    href: "/send",
    soon: true,
  },
];

/** The chooser body, so a sheet and a screen cannot drift. */
export function SendOptionList({
  options = SEND_OPTIONS,
}: {
  options?: SendOption[];
}) {
  return (
    <ul className="flex flex-col gap-6 rounded-surface bg-jumpa-neutral-50 px-5 py-4">
      {options.map(({ id, ...option }) => (
        <li key={id}>
          <OptionRow {...option} />
        </li>
      ))}
    </ul>
  );
}
