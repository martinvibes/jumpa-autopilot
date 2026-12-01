import type { PayeeCategory } from "@/lib/chat";
import { cn } from "@/lib/cn";
import { PAYEE_CATEGORY } from "./payee-meta";

const SIZE = {
  sm: { box: "size-8", icon: "size-4" },
  md: { box: "size-10", icon: "size-5" },
} as const;

/** The category glyph on a lavender disc; greyed once the payee is off. */
export function PayeeAvatar({
  category,
  size = "md",
  muted = false,
}: {
  category: PayeeCategory;
  size?: keyof typeof SIZE;
  muted?: boolean;
}) {
  const { Icon } = PAYEE_CATEGORY[category];
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-panel",
        SIZE[size].box,
        muted
          ? "bg-jumpa-neutral-100 text-jumpa-neutral-500"
          : "bg-jumpa-primary-50 text-jumpa-primary-600",
      )}
    >
      <Icon className={SIZE[size].icon} />
    </span>
  );
}
