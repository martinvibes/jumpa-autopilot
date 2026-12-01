import type { ComponentType, SVGProps } from "react";
import { FlashIcon } from "@/components/ui/icons/flash";
import { HouseLineIcon } from "@/components/ui/icons/house-line";
import { ReceiptAltIcon } from "@/components/ui/icons/receipt-alt";
import { UsersIcon } from "@/components/ui/icons/users";
import { WifiIcon } from "@/components/ui/icons/wifi";
import type { PayeeCategory } from "@/lib/chat";

/** Label and glyph per payee category, in the order the chips show them. */
export const PAYEE_CATEGORY: Record<
  PayeeCategory,
  { label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }
> = {
  electricity: { label: "Electricity", Icon: FlashIcon },
  rent: { label: "Rent", Icon: HouseLineIcon },
  internet: { label: "Internet", Icon: WifiIcon },
  family: { label: "Family", Icon: UsersIcon },
  other: { label: "Other", Icon: ReceiptAltIcon },
};

/** Digits and one point, six places at most: QOR's own precision. */
export const sanitiseQor = (raw: string) => {
  const [whole, ...rest] = raw.replace(/[^\d.]/g, "").split(".");
  return rest.length ? `${whole}.${rest.join("").slice(0, 6)}` : whole;
};
