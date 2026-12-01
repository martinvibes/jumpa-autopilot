import { runDuePlans } from "@/lib/plan-runner";

const TICK_MS = 15_000;
const flag = globalThis as typeof globalThis & { __autopilotTicker?: boolean };

/** One interval per process, even across dev reloads. */
export function startTicker() {
  if (flag.__autopilotTicker) return;
  flag.__autopilotTicker = true;
  setInterval(() => {
    runDuePlans().catch((err) => console.error("[plans]", err));
  }, TICK_MS).unref();
}
