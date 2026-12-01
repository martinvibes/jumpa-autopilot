import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { MessageSignature } from "@qorechain/qoresign";
import { saveNow } from "@/lib/autopilot";
import type { ActionResult, ScheduleStatus } from "@/lib/chat";
import { mandateHash, signAsSaver, verifySaverSigned } from "@/lib/mandate";
import { agentKey, ownerAccount } from "@/lib/qorechain/keys";
import { CHAIN_ID, formatQor, parseQor } from "@/lib/qorechain/network";
import { readState } from "@/lib/state";

// Scheduled saves: the saver signs a standing instruction once, the agent runs it on its own,
// and the chain still enforces the linked rule on every save.

const FILE = join(process.cwd(), ".data", "schedule.json");
const HEADER = "Jumpa Autopilot schedule v1";

export const MIN_EVERY_SECONDS = 60;
export const MAX_EVERY_SECONDS = 7 * 86_400;

export interface Schedule {
  amountQor: string;
  everySeconds: number;
  active: boolean;
  createdAt: string;
  nextAt: string;
  runs: number;
  lastRunAt?: string;
  lastResult?: ActionResult;
  /** Why the agent stopped on its own, in words the saver can act on. */
  pausedReason?: string;
  /** The saver's hybrid-signed instruction, re-verified against the chain before every run. */
  instruction: { text: string; signature: MessageSignature; hash: string };
}

/** What the browser needs, without the signature bytes. */
export function scheduleStatus(s: Schedule): ScheduleStatus {
  return {
    amountQor: s.amountQor,
    everySeconds: s.everySeconds,
    every: describeEvery(s.everySeconds),
    active: s.active,
    nextAt: s.nextAt,
    runs: s.runs,
    instructionHash: s.instruction.hash,
    pausedReason: s.pausedReason,
  };
}

export async function readSchedule(): Promise<Schedule | null> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as Schedule;
  } catch {
    return null;
  }
}

async function writeSchedule(schedule: Schedule): Promise<void> {
  await mkdir(join(process.cwd(), ".data"), { recursive: true });
  await writeFile(FILE, `${JSON.stringify(schedule, null, 2)}\n`);
}

/** "every 1 day", "every 6 hours", "every 1 minute". */
export function describeEvery(seconds: number): string {
  const units: [number, string][] = [
    [86_400, "day"],
    [3_600, "hour"],
    [60, "minute"],
  ];
  for (const [size, name] of units) {
    if (seconds % size === 0) {
      const n = seconds / size;
      return n === 1 ? `every ${name}` : `every ${n} ${name}s`;
    }
  }
  return `every ${seconds} seconds`;
}

function scheduleText(f: {
  account: string;
  agent: string;
  vault: string;
  amountQor: string;
  everySeconds: number;
}): string {
  return [
    HEADER,
    `chain: ${CHAIN_ID}`,
    `account: ${f.account}`,
    `agent: ${f.agent}`,
    `vault: ${f.vault}`,
    `save: ${f.amountQor} QOR`,
    `every: ${f.everySeconds} seconds`,
    `issued: ${new Date().toISOString()}`,
  ].join("\n");
}

/** The saver signs and starts a schedule. The first save is due right away. */
export async function startSchedule(input: {
  amountQor: string;
  everySeconds: number;
}): Promise<Schedule> {
  const amount = parseQor(input.amountQor);
  if (amount <= 0n) throw new Error("The amount must be above zero");
  const everySeconds = Math.round(Number(input.everySeconds));
  if (!(everySeconds >= MIN_EVERY_SECONDS && everySeconds <= MAX_EVERY_SECONDS))
    throw new Error("Pick an interval between one minute and one week");

  const { vault, mandate } = await readState();
  if (!vault) throw new Error("No vault yet. Run npm run chain:setup first.");
  if (!mandate) throw new Error("Sign a savings rule before scheduling saves");

  const owner = await ownerAccount();
  const text = scheduleText({
    account: owner.cosmos,
    agent: agentKey().address,
    vault,
    amountQor: formatQor(amount),
    everySeconds,
  });
  const signature = await signAsSaver(text);
  await verifySaverSigned(HEADER, text, signature, owner.cosmos);

  const now = new Date().toISOString();
  const schedule: Schedule = {
    amountQor: formatQor(amount),
    everySeconds,
    active: true,
    createdAt: now,
    nextAt: now,
    runs: 0,
    instruction: { text, signature, hash: mandateHash(text) },
  };
  await writeSchedule(schedule);
  return schedule;
}

export async function stopSchedule(reason?: string): Promise<Schedule | null> {
  const schedule = await readSchedule();
  if (!schedule) return null;
  schedule.active = false;
  schedule.pausedReason = reason;
  await writeSchedule(schedule);
  return schedule;
}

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
        HEADER,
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
      result = await saveNow(schedule.amountQor);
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
