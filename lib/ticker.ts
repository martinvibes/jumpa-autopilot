import { runDueAutomations } from "@/lib/automation-runner";
import { runDuePlans } from "@/lib/plan-runner";

const TICK_MS = 15_000;
const flag = globalThis as typeof globalThis & { __autopilotTicker?: boolean };

/** One interval per process, even across dev reloads. */
export function startTicker() {
  if (flag.__autopilotTicker) return;
  flag.__autopilotTicker = true;
  setInterval(() => {
    // Smart triggers run after the plans, so the two never share the relayer at once.
    runDuePlans()
      .catch((err) => console.error("[plans]", err))
      .then(() => runDueAutomations())
      .catch((err) => console.error("[triggers]", err));
  }, TICK_MS).unref();
}
