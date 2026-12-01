// Starts the scheduled-save ticker once per Node server; set AUTOPILOT_SCHEDULER=off to rely on /api/schedule/tick.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (process.env.AUTOPILOT_SCHEDULER === "off") return;
  const { startTicker } = await import("./lib/ticker");
  startTicker();
}
