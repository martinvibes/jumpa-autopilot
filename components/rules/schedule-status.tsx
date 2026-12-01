import Link from "next/link";
import { CalendarDaysIcon } from "@/components/ui/icons/calendar-days";
import { LocalTime } from "@/components/ui/local-time";
import { cn } from "@/lib/cn";
import { chatWith } from "@/lib/routes";
import { readSchedule, scheduleStatus } from "@/lib/schedule";
import { StopSchedule } from "./stop-schedule";

const SURFACE =
  "flex items-center gap-3 rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-5 py-4";

/** The recurring save, if any: what runs, when it runs next, and a way to stop it. */
export async function ScheduleStatus({
  /** Rules shows the empty state too; Home only shows a schedule that exists. */
  showEmpty = false,
}: {
  showEmpty?: boolean;
}) {
  const raw = await readSchedule().catch(() => null);
  const schedule = raw ? scheduleStatus(raw) : null;

  if (!schedule) {
    if (!showEmpty) return null;
    return (
      <Link
        prefetch
        href={chatWith("Save 0.5 QOR for me every day")}
        className={cn(SURFACE, "tap active:scale-[0.99]")}
      >
        <Glyph active={false} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm leading-4 font-semibold text-jumpa-black">
            No scheduled saves
          </span>
          <span className="text-xs leading-4 text-jumpa-neutral-500">
            Ask in chat, e.g. &ldquo;save 0.5 QOR every day&rdquo;
          </span>
        </span>
      </Link>
    );
  }

  return (
    <section className={SURFACE}>
      <Glyph active={schedule.active} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-sm leading-4 font-semibold text-jumpa-black">
          {schedule.active ? "Saving" : "Schedule stopped:"}{" "}
          {schedule.amountQor} QOR {schedule.every}
        </span>
        <span className="text-xs leading-4 text-jumpa-neutral-500">
          {schedule.active ? (
            <>
              Next run <LocalTime at={schedule.nextAt} /> ·{" "}
              {schedule.runs === 1 ? "1 run" : `${schedule.runs} runs`} so far
            </>
          ) : (
            (schedule.pausedReason ?? "Stopped")
          )}
        </span>
      </span>
      {schedule.active ? <StopSchedule /> : null}
    </section>
  );
}

function Glyph({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full",
        active
          ? "bg-jumpa-primary-600 text-jumpa-alt-400"
          : "bg-jumpa-neutral-95 text-jumpa-neutral-450",
      )}
    >
      <CalendarDaysIcon className="size-5" />
    </span>
  );
}
