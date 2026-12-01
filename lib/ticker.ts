import { runDueSave } from "@/lib/schedule-runner";

const TICK_MS = 15_000;
const flag = globalThis as typeof globalThis & { __autopilotTicker?: boolean };

/** One interval per process, even across dev reloads. */
export function startTicker() {
  if (flag.__autopilotTicker) return;
  flag.__autopilotTicker = true;
  setInterval(() => {
    runDueSave().catch((err) => console.error("[schedule]", err));
  }, TICK_MS).unref();
}
