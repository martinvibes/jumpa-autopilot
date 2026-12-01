import { PlusIcon } from "@/components/ui/icons/plus";
import { ShieldCheckIcon } from "@/components/ui/icons/shield-check";

const CONTROL =
  "flex items-center justify-center rounded-pill bg-jumpa-white/70 text-jumpa-grey-600 " +
  "ring-1 ring-jumpa-black/6 shadow-xs backdrop-blur-md";

/** A faint wash behind the bar, faded out so it leaves no line across the transcript. */
const HEADER_BLUR =
  "before:pointer-events-none before:absolute before:inset-0 before:-z-10 " +
  "before:backdrop-blur-[3px] " +
  "before:[mask-image:linear-gradient(to_bottom,black_45%,transparent)]";

/** Jumpa's chat bar: network badge on the left, new thread on the right. */
export function AutopilotHeader({ onNew }: { onNew: () => void }) {
  return (
    <header
      className={`sticky top-0 z-50 flex items-center justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top)+13px)] pb-2 ${HEADER_BLUR}`}
    >
      <span
        className={`${CONTROL} h-10 gap-2 px-4 text-sm leading-4 font-medium text-jumpa-primary-950`}
      >
        <ShieldCheckIcon className="size-4.5 text-jumpa-primary-600" />
        Autopilot · QoreChain testnet
      </span>
      <button
        type="button"
        onClick={onNew}
        aria-label="New conversation"
        className="flex size-10 shrink-0 items-center justify-center rounded-pill bg-jumpa-primary-600 text-jumpa-white shadow-sm tap hover:bg-jumpa-primary-500 active:scale-95"
      >
        <PlusIcon className="size-4.5" />
      </button>
    </header>
  );
}
