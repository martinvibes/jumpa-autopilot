import { payNow, saveNow } from "@/lib/autopilot";
import type { ActionResult } from "@/lib/chat";
import { type Plan, readPlans, updatePlan, verifyPlan } from "@/lib/plans";
import { formatQor, parseQor } from "@/lib/qorechain/network";

const RETRY_MS = 60_000;

export const nextUtcMidnight = (from: Date) =>
  new Date(
    Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate() + 1),
  );

const after = (from: Date, seconds: number) =>
  new Date(from.getTime() + seconds * 1000);

/** Turns the chain's verdict into the next step: carry on, wait for the cap to reset, or stop. */
function verdict(
  result: ActionResult,
  now: Date,
  everySeconds: number,
): { nextAt: Date } | { stop: string } {
  const reason = result.reason ?? "";
  if (result.ok) return { nextAt: after(now, everySeconds) };
  // AutoPay's own refusals repeat on every run until the saver changes the payee.
  const autopay = reason.match(/^AutoPay (\w+)/)?.[1];
  if (autopay === "OverPayeeLimit")
    return {
      stop: "Each payment is above the most you approved for this payee",
    };
  if (autopay === "UnknownPayee" || autopay === "PayeeInactive")
    return { stop: "This payee is no longer approved in AutoPay" };
  // The daily cap is shared by every plan, so all of them wait for the reset.
  if (/daily/i.test(reason)) return { nextAt: nextUtcMidnight(now) };
  if (/per-tx/i.test(reason))
    return {
      stop:
        result.action === "pay"
          ? "Each payment in this plan is above the per-transaction cap you signed, so the chain refuses every one"
          : "Each save in this plan is above the per-save cap you signed, so the chain refuses every one",
    };
  if (/expired|revoked|not found|not linked/i.test(reason))
    return { stop: "The agent's link is no longer active on chain" };
  return { nextAt: after(now, everySeconds) };
}

/** Network trouble is worth another try soon; anything else means the plan can't run. */
export const isTransient = (err: unknown) =>
  /fetch failed|timeout|timed out|ECONN|ENOTFOUND|EAI_AGAIN|socket|5\d\d/i.test(
    err instanceof Error ? err.message : String(err),
  );

const message = (err: unknown) =>
  err instanceof Error ? err.message : String(err);

/** One due plan: verify, book the next slot, save, then record what the chain said. */
async function runPlan(plan: Plan, now: Date): Promise<ActionResult | null> {
  try {
    await verifyPlan(plan);
  } catch (err) {
    await updatePlan(plan.id, (p) => {
      p.status = "stopped";
      p.pausedReason = `The signed plan no longer verifies: ${message(err)}`;
    });
    return null;
  }

  // Book the next slot before acting, so a crash mid-save cannot fire twice.
  let claimed = false;
  await updatePlan(plan.id, (p) => {
    if (p.status !== "running" || new Date(p.nextAt) > now) return false;
    p.nextAt = after(now, p.everySeconds).toISOString();
    claimed = true;
  });
  if (!claimed) return null;

  // Never save past the goal: the last run tops it up exactly.
  let amount = parseQor(plan.amountQor);
  if (plan.goalQor) {
    const left = parseQor(plan.goalQor) - parseQor(plan.savedQor);
    if (left < amount) amount = left;
  }
  if (amount <= 0n) {
    await updatePlan(plan.id, (p) => {
      p.status = "completed";
      p.pausedReason = "Goal reached";
    });
    return null;
  }

  let result: ActionResult;
  try {
    const run = { id: plan.id, name: plan.name };
    result =
      plan.kind === "pay" && plan.payee
        ? await payNow(plan.payee, formatQor(amount), "schedule", run)
        : await saveNow(formatQor(amount), "schedule", run);
  } catch (err) {
    const transient = isTransient(err);
    await updatePlan(plan.id, (p) => {
      if (transient) p.nextAt = after(now, RETRY_MS / 1000).toISOString();
      else {
        p.status = "stopped";
        p.pausedReason = message(err);
      }
    });
    console.error("[plans]", plan.name, message(err));
    return null;
  }

  const next = verdict(result, now, plan.everySeconds);
  await updatePlan(plan.id, (p) => {
    p.runs += 1;
    p.lastRunAt = now.toISOString();
    p.lastResult = result;
    if (result.ok)
      p.savedQor = formatQor(
        parseQor(p.savedQor) + parseQor(result.amountQor ?? "0"),
      );
    if ("stop" in next) {
      p.status = "stopped";
      p.pausedReason = next.stop;
    } else if (p.goalQor && parseQor(p.savedQor) >= parseQor(p.goalQor)) {
      p.status = "completed";
      p.pausedReason = "Goal reached";
    } else if (p.status === "running") p.nextAt = next.nextAt.toISOString();
  });
  return result;
}

const lock = globalThis as typeof globalThis & { __autopilotTick?: boolean };

/** Runs every plan that is due, oldest slot first. Safe to call often; overlapping calls are skipped. */
export async function runDuePlans(now = new Date()): Promise<ActionResult[]> {
  if (lock.__autopilotTick) return [];
  lock.__autopilotTick = true;
  try {
    const due = (await readPlans())
      .filter((p) => p.status === "running" && new Date(p.nextAt) <= now)
      .sort((a, b) => a.nextAt.localeCompare(b.nextAt));
    const results: ActionResult[] = [];
    for (const plan of due) {
      const result = await runPlan(plan, now);
      if (result) results.push(result);
      // Once the shared daily cap is spent, the rest would only collect the same refusal.
      if (result && !result.ok && /daily/i.test(result.reason ?? "")) {
        for (const rest of due.slice(due.indexOf(plan) + 1))
          await updatePlan(rest.id, (p) => {
            if (p.status !== "running") return false;
            p.nextAt = nextUtcMidnight(now).toISOString();
          });
        break;
      }
    }
    return results;
  } finally {
    lock.__autopilotTick = false;
  }
}
