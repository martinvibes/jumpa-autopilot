import { ChevronRightIcon } from "@/components/ui/icons/chevron-right";
import type { PayeeView } from "@/lib/chat";
import { PayeeAvatar } from "./payee-avatar";
import { PAYEE_CATEGORY } from "./payee-meta";

/** One approved payee: who, what for, and the most one payment may send. */
export function PayeeTile({
  payee,
  onOpen,
}: {
  payee: PayeeView;
  onOpen: () => void;
}) {
  return (
    // inset-ring, not border: the card keeps the same box whatever its stroke.
    <button
      type="button"
      onClick={onOpen}
      className="tap flex w-full items-center gap-3 rounded-surface bg-jumpa-neutral-50 p-4 text-left inset-ring-1 inset-ring-jumpa-neutral-100 active:scale-[0.99]"
    >
      <PayeeAvatar category={payee.category} muted={!payee.active} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-sm leading-4 font-semibold text-jumpa-black">
          {payee.name}
        </span>
        <span className="truncate text-caption leading-3.5 text-jumpa-neutral-500">
          {PAYEE_CATEGORY[payee.category].label}
          {payee.demo ? " · testnet stand-in" : ""}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-sm leading-4 font-semibold text-jumpa-black">
          {payee.maxQor} QOR
        </span>
        <span className="text-caption leading-3.5 text-jumpa-neutral-500">
          max per payment
        </span>
      </span>
      <ChevronRightIcon className="size-5 shrink-0 text-jumpa-neutral-300" />
    </button>
  );
}
