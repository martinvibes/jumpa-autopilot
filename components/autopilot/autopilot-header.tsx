import Link from "next/link";
import { CloseIcon } from "@/components/ui/icons/close";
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

/** Jumpa's chat bar: close to home, the network the agent answers to, new thread. */
export function AutopilotHeader({ onNew }: { onNew: () => void }) {
  return (
    <header
      className={`sticky top-0 z-50 flex items-center justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top)+13px)] pb-2 ${HEADER_BLUR}`}
    >
      <Link
        prefetch
        href="/home"
        aria-label="Close chat"
        className={`${CONTROL} tap size-10 hover:bg-jumpa-white active:scale-95`}
      >
        <CloseIcon className="size-4.5" />
      </Link>

      <span
        className={`${CONTROL} h-10 gap-2 px-4 text-sm leading-4 font-medium text-jumpa-primary-950`}
      >
        <ShieldCheckIcon className="size-4.5 text-jumpa-primary-600" />
        Autopilot
        <span className="flex items-center gap-1.5 rounded-pill bg-jumpa-primary-50 px-2 py-1 text-2xs leading-3 font-semibold text-jumpa-primary-600">
          <span
            aria-hidden="true"
            className="size-1.5 animate-pulse rounded-full bg-jumpa-success-500"
          />
          Testnet
        </span>
      </span>

      <button
        type="button"
        onClick={onNew}
        aria-label="New conversation"
        className="tap flex size-10 shrink-0 items-center justify-center rounded-pill bg-jumpa-primary-600 text-jumpa-white shadow-sm hover:bg-jumpa-primary-500 active:scale-95"
      >
        <PlusIcon className="size-4.5" />
      </button>
    </header>
  );
}
