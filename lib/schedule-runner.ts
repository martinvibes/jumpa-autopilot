import { saveNow } from "@/lib/autopilot";
import type { ActionResult } from "@/lib/chat";
import { verifySaverSigned } from "@/lib/mandate";
import { ownerAccount } from "@/lib/qorechain/keys";
import {
  readSchedule,
  SCHEDULE_HEADER,
  stopSchedule,
  writeSchedule,
} from "@/lib/schedule";

const nextUtcMidnight = (from: Date) =>
  new Date(
    Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate() + 1),
  );

/** Turns the chain's verdict into the next step: carry on, wait for the cap to reset, or stop. */
function plan(result: ActionResult, now: Date, everySeconds: number) {
  const reason = result.reason ?? "";
  if (result.ok) {
    return { nextAt: new Date(now.getTime() + everySeconds * 1000) };
  }
  if (/daily/i.test(reason)) {
    return { nextAt: nextUtcMidnight(now) };
  }
  if (/per-tx/i.test(reason)) {
    return {
      stop: "Each scheduled save is above the per-save cap you signed, so the chain refuses every one",
    };
  }
  if (/expired|revoked|not found|not linked/i.test(reason)) {
    return { stop: "The agent's link is no longer active on chain" };
  }
  return { nextAt: new Date(now.getTime() + everySeconds * 1000) };
}

const lock = globalThis as typeof globalThis & { __autopilotTick?: boolean };

/** Runs the scheduled save if one is due. Safe to call often; overlapping calls are skipped. */
export async function runDueSave(
  now = new Date(),
): Promise<ActionResult | null> {
  if (lock.__autopilotTick) return null;
  lock.__autopilotTick = true;
  try {
    const schedule = await readSchedule();
    if (!schedule?.active || new Date(schedule.nextAt) > now) return null;

    const owner = await ownerAccount();
    try {
      await verifySaverSigned(
        SCHEDULE_HEADER,
        schedule.instruction.text,
        schedule.instruction.signature,
        owner.cosmos,
      );
    } catch (err) {
      await stopSchedule(
        `The signed schedule no longer verifies: ${err instanceof Error ? err.message : err}`,
      );
      return null;
    }

    // Book the next slot before acting, so a crash mid-save cannot fire twice.
    schedule.nextAt = new Date(
      now.getTime() + schedule.everySeconds * 1000,
    ).toISOString();
    await writeSchedule(schedule);

    let result: ActionResult;
    try {
      result = await saveNow(schedule.amountQor, "schedule");
    } catch (err) {
      await stopSchedule(err instanceof Error ? err.message : String(err));
      return null;
    }

    const next = plan(result, now, schedule.everySeconds);
    schedule.runs += 1;
    schedule.lastRunAt = now.toISOString();
    schedule.lastResult = result;
    if (next.stop) {
      schedule.active = false;
      schedule.pausedReason = next.stop;
    } else if (next.nextAt) {
      schedule.nextAt = next.nextAt.toISOString();
    }
    await writeSchedule(schedule);
    return result;
  } finally {
    lock.__autopilotTick = false;
  }
}
