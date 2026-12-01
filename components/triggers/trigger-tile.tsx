import { ChevronRightIcon } from "@/components/ui/icons/chevron-right";
import { LocalTime } from "@/components/ui/local-time";
import type { AutomationView } from "@/lib/chat";
import { saves, TRIGGER_STATUS, template } from "./trigger-meta";

/** What the trigger is waiting for, or why it isn't. */
function waiting(a: AutomationView) {
  if (a.status !== "running") return a.pausedReason ?? "Not watching";
  if (a.lastNote) return a.lastNote;
  if (a.kind === "sweep") return "Waiting for money to come in";
  return a.nextCheckAt ? (
    <>
      Next check <LocalTime at={a.nextCheckAt} />
    </>
  ) : (
    "Watching your wallet"
  );
}

/** One smart trigger in the list: what it watches, what it has done, and what it waits for. */
export function TriggerTile({
  automation: a,
  onOpen,
}: {
  automation: AutomationView;
  onOpen: () => void;
}) {
  const status = TRIGGER_STATUS[a.status];
  const { Icon } = template(a.kind);

  return (
    // inset-ring, not border: the card keeps the same box whatever its stroke.
    <button
      type="button"
      onClick={onOpen}
      className="tap flex w-full flex-col gap-4 rounded-surface bg-jumpa-neutral-50 p-4 text-left inset-ring-1 inset-ring-jumpa-neutral-100 active:scale-[0.99]"
    >
      <span className="flex items-center gap-3">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-panel ${status.tile}`}
        >
          <Icon className="size-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-sm leading-4 font-semibold text-jumpa-black">
            {a.name}
          </span>
          <span className="flex items-center gap-2">
            <span
              className={`shrink-0 rounded-pill px-2 py-0.5 text-2xs leading-3 font-semibold ${status.pill}`}
            >
              {status.label}
            </span>
            <span className="truncate text-caption leading-3.5 text-jumpa-neutral-500">
              {a.summary}
            </span>
          </span>
        </span>
        <ChevronRightIcon className="size-5 shrink-0 text-jumpa-neutral-300" />
      </span>

      <span className="flex flex-col gap-2">
        <span className="flex items-baseline gap-1 whitespace-nowrap">
          <span className="text-base leading-5 font-semibold text-jumpa-black">
            {saves(a) ? `${a.savedQor} QOR` : `${a.belowQor} QOR`}
          </span>
          <span className="min-w-0 truncate text-xs leading-4 text-jumpa-neutral-500">
            {saves(a) ? "saved" : "is the line"}
          </span>
        </span>
        <span className="flex items-center justify-between gap-3 text-caption leading-3.5">
          <span className="min-w-0 truncate font-medium text-jumpa-neutral-500">
            {waiting(a)}
          </span>
          <span className="shrink-0 font-semibold text-jumpa-primary-600">
            {saves(a)
              ? a.runs === 1
                ? "1 save"
                : `${a.runs} saves`
              : a.runs === 1
                ? "Fired once"
                : `Fired ${a.runs} times`}
          </span>
        </span>
      </span>
    </button>
  );
}
