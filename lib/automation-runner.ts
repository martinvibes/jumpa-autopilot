import {
  type Automation,
  CHECK_SECONDS,
  claimTransfer,
  MIN_SAVE_UQOR,
  noteRun,
  readAutomations,
  releaseTransfer,
  updateAutomation,
  verifyAutomation,
} from "@/lib/automations";
import { saveNow } from "@/lib/autopilot";
import { type ActionResult, plainReason } from "@/lib/chat";
import { isTransient, nextUtcMidnight } from "@/lib/plan-runner";
import { changePlan, readPlans } from "@/lib/plans";
import { ownerAccount } from "@/lib/qorechain/keys";
import { balanceUqor, formatQor, parseQor } from "@/lib/qorechain/network";
import { readState } from "@/lib/state";
import { syncReceives } from "@/lib/wallet";

// Runs the signed smart triggers after the plans on every tick. Each save goes through saveNow,
// so the chain's caps decide; an amount is never shrunk to fit one.

const after = (from: Date, seconds: number) =>
  new Date(from.getTime() + seconds * 1000);

const message = (err: unknown) =>
  err instanceof Error ? err.message : String(err);

const LINK_GONE = /expired|revoked|not found|not linked/i;

/** A signature that no longer verifies ends the trigger; a network blip only skips this tick. */
async function verified(a: Automation): Promise<boolean> {
  try {
    await verifyAutomation(a);
    return true;
  } catch (err) {
    if (isTransient(err)) return false;
    await updateAutomation(a.id, (x) => {
      x.status = "stopped";
      x.pausedReason = `The signed trigger no longer verifies: ${message(err)}`;
    });
    return false;
  }
}

/** Books the next wallet read before acting, so overlapping ticks can't both fire. */
async function claimCheck(a: Automation, now: Date): Promise<boolean> {
  let claimed = false;
  await updateAutomation(a.id, (x) => {
    if (x.status !== "running" || new Date(x.nextCheckAt) > now) return false;
    x.nextCheckAt = after(now, CHECK_SECONDS[x.kind]).toISOString();
    claimed = true;
  });
  return claimed;
}

/** Saves for a trigger and records the chain's verdict on it. */
async function save(
  a: Automation,
  amount: bigint,
  now: Date,
  note: (result: ActionResult) => string,
): Promise<ActionResult | "transient" | null> {
  let result: ActionResult;
  try {
    result = await saveNow(formatQor(amount), "automation", {
      id: a.id,
      name: a.name,
    });
  } catch (err) {
    if (isTransient(err)) return "transient";
    await updateAutomation(a.id, (x) => {
      x.status = "stopped";
      x.pausedReason = message(err);
    });
    console.error("[triggers]", a.name, message(err));
    return null;
  }

  const reason = result.reason ?? "";
  await updateAutomation(a.id, (x) => {
    x.runs += 1;
    x.lastRunAt = now.toISOString();
    x.lastResult = result;
    noteRun(x, now.toISOString(), note(result));
    if (result.ok)
      x.savedQor = formatQor(
        parseQor(x.savedQor) + parseQor(result.amountQor ?? "0"),
      );
    if (LINK_GONE.test(reason)) {
      x.status = "stopped";
      x.pausedReason = "The agent's link is no longer active on chain";
    } else if (x.kind === "floor" && /daily/i.test(reason)) {
      // The cap resets at 00:00 UTC; asking before then only collects the same refusal.
      x.nextCheckAt = nextUtcMidnight(now).toISOString();
    } else if (x.kind === "floor" && /per-tx/i.test(reason)) {
      x.status = "paused";
      x.pausedReason = `The ${result.amountQor} QOR above your floor is over the per-save cap you signed, so the chain refused it. Resume once you've moved some out or raised the cap.`;
    }
  });
  return result;
}

const verdictNote = (result: ActionResult, ok: string) =>
  result.ok
    ? ok
    : `Refused by the chain: ${
        result.reason ? plainReason(result.reason) : "no reason given"
      }`;

/** Saves the signed share of every transfer that landed since the sweep started, once each. */
async function runSweep(a: Automation, now: Date): Promise<ActionResult[]> {
  await syncReceives().catch((err) =>
    console.warn("[triggers] receives:", message(err)),
  );
  const { activity } = await readState();
  const since = Date.parse(a.since ?? a.createdAt);
  const seen = new Set(a.handled ?? []);
  const fresh = activity
    .filter(
      (e) =>
        e.action === "receive" &&
        e.ok &&
        e.txHash &&
        e.amountQor &&
        Date.parse(e.at) >= since &&
        !seen.has(e.txHash.toUpperCase()),
    )
    .reverse();
  if (!fresh.length || !(await verified(a))) return [];

  const results: ActionResult[] = [];
  for (const transfer of fresh) {
    const hash = String(transfer.txHash);
    let claimed = false;
    await updateAutomation(a.id, (x) => {
      if (x.status !== "running" || !claimTransfer(x, hash)) return false;
      claimed = true;
    });
    if (!claimed) continue;

    const incoming = parseQor(transfer.amountQor ?? "0");
    const amount = (incoming * BigInt(a.percent ?? 0)) / 100n;
    if (amount < MIN_SAVE_UQOR) {
      await updateAutomation(a.id, (x) => {
        noteRun(
          x,
          now.toISOString(),
          `${transfer.amountQor} QOR came in; ${a.percent}% of it is too small to save`,
        );
      });
      continue;
    }

    const outcome = await save(a, amount, now, (r) =>
      verdictNote(
        r,
        `Saved ${r.amountQor} QOR, ${a.percent}% of ${transfer.amountQor} QOR that came in`,
      ),
    );
    if (outcome === "transient") {
      await updateAutomation(a.id, (x) => {
        releaseTransfer(x, hash);
      });
      break;
    }
    if (!outcome) break;
    results.push(outcome);
    if (LINK_GONE.test(outcome.reason ?? "")) break;
  }
  return results;
}

/** Saves everything above the floor, read on its own clock rather than every tick. */
async function runFloor(a: Automation, now: Date): Promise<ActionResult[]> {
  if (!(await claimCheck(a, now))) return [];
  const owner = await ownerAccount();
  const wallet = await balanceUqor(owner.cosmos);
  const excess = wallet - parseQor(a.floorQor ?? "0");
  if (excess < MIN_SAVE_UQOR || !(await verified(a))) return [];

  const outcome = await save(a, excess, now, (r) =>
    verdictNote(
      r,
      `Saved ${r.amountQor} QOR above your ${a.floorQor} QOR floor`,
    ),
  );
  return outcome && outcome !== "transient" ? [outcome] : [];
}

/** Pauses every running plan once the wallet drops below the line; re-arms when it climbs back. */
async function runSafety(a: Automation, now: Date): Promise<void> {
  if (!(await claimCheck(a, now))) return;
  const owner = await ownerAccount();
  const wallet = await balanceUqor(owner.cosmos);
  const line = parseQor(a.belowQor ?? "0");

  if (wallet >= line) {
    if (a.armed === false)
      await updateAutomation(a.id, (x) => {
        x.armed = true;
      });
    return;
  }
  if (a.armed === false || !(await verified(a))) return;

  const running = (await readPlans()).filter((p) => p.status === "running");
  const reason = `Paused by Safety stop: wallet under ${a.belowQor} QOR`;
  let paused = 0;
  for (const plan of running) {
    try {
      await changePlan(plan.id, "pause", reason);
      paused += 1;
    } catch {
      // Paused or ended in the meantime; nothing to do.
    }
  }
  const at = `wallet at ${formatQor(wallet)} QOR, under ${a.belowQor} QOR`;
  await updateAutomation(a.id, (x) => {
    x.armed = false;
    x.runs += 1;
    x.lastRunAt = now.toISOString();
    noteRun(
      x,
      now.toISOString(),
      paused
        ? `Paused ${paused} ${paused === 1 ? "plan" : "plans"}: ${at}`
        : `No plans were running: ${at}`,
    );
  });
  console.info("[triggers] safety stop fired,", `${paused} paused,`, at);
}

const lock = globalThis as typeof globalThis & {
  __autopilotTriggers?: boolean;
};

/** Safety first, then sweeps, then floors. Safe to call often; overlapping calls are skipped. */
export async function runDueAutomations(
  now = new Date(),
): Promise<ActionResult[]> {
  if (lock.__autopilotTriggers) return [];
  lock.__autopilotTriggers = true;
  try {
    const running = (await readAutomations()).filter(
      (a) => a.status === "running",
    );
    const results: ActionResult[] = [];
    for (const kind of ["safety", "sweep", "floor"] as const) {
      for (const a of running.filter((x) => x.kind === kind)) {
        try {
          if (kind === "safety") await runSafety(a, now);
          else
            results.push(
              ...(await (kind === "sweep" ? runSweep : runFloor)(a, now)),
            );
        } catch (err) {
          // One trigger's fault never blocks the others.
          console.error("[triggers]", a.name, message(err));
        }
      }
    }
    return results;
  } finally {
    lock.__autopilotTriggers = false;
  }
}
