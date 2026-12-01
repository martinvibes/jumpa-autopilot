import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { MessageSignature } from "@qorechain/qoresign";
import type {
  ActionResult,
  PlanProposal,
  PlanStatus,
  PlanView,
} from "@/lib/chat";
import { mandateHash, signAsSaver, verifySaverSigned } from "@/lib/mandate";
import { fetchAgentLink } from "@/lib/qorechain/agent";
import { agentKey, ownerAccount } from "@/lib/qorechain/keys";
import { CHAIN_ID, formatQor, parseQor } from "@/lib/qorechain/network";
import { readState } from "@/lib/state";

// Savings plans: the saver signs each one once, the agent runs it on its own (lib/plan-runner.ts),
// and the chain still enforces the one linked rule on every save, across all plans.

const DIR = join(process.cwd(), ".data");
const FILE = join(DIR, "plans.json");
/** The single schedule this replaced; read once to migrate it. */
const LEGACY_FILE = join(DIR, "schedule.json");

export const PLAN_HEADER = "Jumpa Autopilot plan v1";
export const LEGACY_HEADER = "Jumpa Autopilot schedule v1";

export const MIN_EVERY_SECONDS = 60;
export const MAX_EVERY_SECONDS = 7 * 86_400;
export const MAX_NAME_LENGTH = 40;
const MAX_OPEN_PLANS = 8;

export interface Plan {
  id: string;
  name: string;
  amountQor: string;
  everySeconds: number;
  goalQor?: string;
  status: PlanStatus;
  createdAt: string;
  nextAt: string;
  runs: number;
  savedQor: string;
  lastRunAt?: string;
  lastResult?: ActionResult;
  pausedReason?: string;
  /** The saver's hybrid-signed instruction, re-verified against the chain before every run. */
  instruction: { text: string; signature: MessageSignature; hash: string };
  /** Status changes since it started; absent on plans saved before they were recorded. */
  history?: PlanChange[];
}

/** One status change, stamped when it is written. */
export interface PlanChange {
  at: string;
  status: PlanStatus;
  reason?: string;
}

/** "every day", "every 6 hours", "every minute". */
export function describeEvery(seconds: number): string {
  const units: [number, string][] = [
    [604_800, "week"],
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

/** One line, no control characters: the name goes into signed text. */
export function cleanName(name: string) {
  return name
    .replace(/[\p{C}\s]+/gu, " ")
    .trim()
    .slice(0, MAX_NAME_LENGTH);
}

/** What the browser needs, without the signature bytes. */
export function planView(plan: Plan): PlanView {
  const goal = plan.goalQor ? parseQor(plan.goalQor) : 0n;
  return {
    id: plan.id,
    name: plan.name,
    amountQor: plan.amountQor,
    everySeconds: plan.everySeconds,
    every: describeEvery(plan.everySeconds),
    goalQor: plan.goalQor,
    status: plan.status,
    createdAt: plan.createdAt,
    nextAt: plan.nextAt,
    runs: plan.runs,
    savedQor: plan.savedQor,
    progress: goal
      ? Math.min(1, Number(parseQor(plan.savedQor)) / Number(goal))
      : undefined,
    lastRunAt: plan.lastRunAt,
    lastResult: plan.lastResult,
    pausedReason: plan.pausedReason,
    instructionHash: plan.instruction.hash,
  };
}

const isMissing = (err: unknown) =>
  (err as NodeJS.ErrnoException)?.code === "ENOENT";

/** Stamps every status change against the file on disk, so each one has a time. */
async function recordChanges(plans: Plan[]): Promise<void> {
  let before: Plan[];
  try {
    before = JSON.parse(await readFile(FILE, "utf8")) as Plan[];
  } catch {
    return;
  }
  const was = new Map(before.map((plan) => [plan.id, plan.status]));
  const at = new Date().toISOString();
  for (const plan of plans) {
    const status = was.get(plan.id);
    if (!status || status === plan.status) continue;
    plan.history = [
      ...(plan.history ?? []),
      { at, status: plan.status, reason: plan.pausedReason },
    ];
  }
}

/** Write to a temp file and rename, so a reader never sees half a file. */
async function writePlans(plans: Plan[]): Promise<void> {
  await recordChanges(plans);
  await mkdir(DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(plans, null, 2)}\n`);
  await rename(tmp, FILE);
}

/** The old single schedule becomes the first plan, keeping its signed instruction. */
async function migrateLegacy(): Promise<Plan[]> {
  let legacy: {
    amountQor: string;
    everySeconds: number;
    active: boolean;
    createdAt: string;
    nextAt: string;
    runs: number;
    lastRunAt?: string;
    lastResult?: ActionResult;
    pausedReason?: string;
    instruction: Plan["instruction"];
  };
  try {
    legacy = JSON.parse(await readFile(LEGACY_FILE, "utf8"));
  } catch (err) {
    if (isMissing(err)) return [];
    throw err;
  }
  const { activity } = await readState();
  const saved = activity
    .filter(
      (a) =>
        a.ok &&
        a.action === "save" &&
        a.trigger === "schedule" &&
        a.at >= legacy.createdAt,
    )
    .reduce((sum, a) => sum + parseQor(a.amountQor ?? "0"), 0n);
  const plans: Plan[] = [
    {
      id: newId(),
      name: legacy.everySeconds === 86_400 ? "Daily savings" : "Savings plan",
      amountQor: legacy.amountQor,
      everySeconds: legacy.everySeconds,
      status: legacy.active ? "running" : "stopped",
      createdAt: legacy.createdAt,
      nextAt: legacy.nextAt,
      runs: legacy.runs,
      savedQor: formatQor(saved),
      lastRunAt: legacy.lastRunAt,
      lastResult: legacy.lastResult,
      pausedReason: legacy.pausedReason,
      instruction: legacy.instruction,
    },
  ];
  await writePlans(plans);
  return plans;
}

export async function readPlans(): Promise<Plan[]> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as Plan[];
  } catch (err) {
    // Anything but a missing file is a real fault; never treat it as "no plans".
    if (!isMissing(err)) throw err;
    return migrateLegacy();
  }
}

const queue = globalThis as typeof globalThis & {
  __autopilotPlans?: Promise<unknown>;
};

/** Read-modify-write one at a time, so the runner and the saver never overwrite each other. */
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = (queue.__autopilotPlans ?? Promise.resolve()).then(task, task);
  queue.__autopilotPlans = run.catch(() => undefined);
  return run;
}

/** Applies `change` to one plan; returning false leaves the file untouched. */
export function updatePlan(
  id: string,
  change: (plan: Plan) => boolean | undefined,
): Promise<Plan | null> {
  return serial(async () => {
    const plans = await readPlans();
    const plan = plans.find((p) => p.id === id);
    if (!plan) return null;
    if (change(plan) === false) return plan;
    await writePlans(plans);
    return plan;
  });
}

const newId = () => `p_${randomUUID().slice(0, 8)}`;

function planText(f: {
  account: string;
  agent: string;
  vault: string;
  id: string;
  name: string;
  amountQor: string;
  everySeconds: number;
  goalQor?: string;
}): string {
  return [
    PLAN_HEADER,
    `chain: ${CHAIN_ID}`,
    `account: ${f.account}`,
    `agent: ${f.agent}`,
    `vault: ${f.vault}`,
    `plan: ${f.name}`,
    `id: ${f.id}`,
    `save: ${f.amountQor} QOR`,
    `every: ${f.everySeconds} seconds`,
    `goal: ${f.goalQor ? `${f.goalQor} QOR` : "none"}`,
    `issued: ${new Date().toISOString()}`,
  ].join("\n");
}

/** Checks a draft against the signed rule; throws in words the saver can act on. */
export async function validatePlan(
  input: Omit<PlanProposal, "every">,
  existing?: Plan[],
): Promise<PlanProposal> {
  const name = cleanName(input.name);
  if (!name) throw new Error("Give the plan a name");
  const amount = parseQor(input.amountQor);
  if (amount <= 0n) throw new Error("The amount must be above zero");
  const everySeconds = Math.round(Number(input.everySeconds));
  if (!(everySeconds >= MIN_EVERY_SECONDS && everySeconds <= MAX_EVERY_SECONDS))
    throw new Error("Pick how often: between every minute and every week");
  const goal = input.goalQor ? parseQor(input.goalQor) : 0n;
  if (input.goalQor && goal <= 0n)
    throw new Error("The goal must be above zero");

  const { mandate } = await readState();
  if (!mandate) throw new Error("Sign a savings rule before starting a plan");
  const cap = parseQor(mandate.rule.perSaveCapQor);
  if (amount > cap)
    throw new Error(
      `${formatQor(amount)} QOR is over your ${mandate.rule.perSaveCapQor} QOR per-save cap, so the chain would refuse every save`,
    );

  const plans = existing ?? (await readPlans());
  const open = plans.filter(
    (p) => p.status === "running" || p.status === "paused",
  );
  if (open.some((p) => p.name.toLowerCase() === name.toLowerCase()))
    throw new Error(`You already have a plan called "${name}"`);
  if (open.length >= MAX_OPEN_PLANS)
    throw new Error(`You can run up to ${MAX_OPEN_PLANS} plans at once`);

  return {
    name,
    amountQor: formatQor(amount),
    everySeconds,
    every: describeEvery(everySeconds),
    goalQor: goal ? formatQor(goal) : undefined,
  };
}

/** The saver signs and starts a plan. The first save is due right away. */
export async function createPlan(
  input: Omit<PlanProposal, "every">,
): Promise<Plan> {
  return serial(async () => {
    const plans = await readPlans();
    const draft = await validatePlan(input, plans);
    const { vault } = await readState();
    if (!vault) throw new Error("No vault yet. Run npm run chain:setup first.");
    if (!(await fetchAgentLink()))
      throw new Error(
        "Autopilot is off. Sign a rule in chat to link it again.",
      );

    const owner = await ownerAccount();
    const id = newId();
    const text = planText({
      account: owner.cosmos,
      agent: agentKey().address,
      vault,
      id,
      ...draft,
    });
    const signature = await signAsSaver(text);
    await verifySaverSigned(PLAN_HEADER, text, signature, owner.cosmos);

    const now = new Date().toISOString();
    const plan: Plan = {
      id,
      name: draft.name,
      amountQor: draft.amountQor,
      everySeconds: draft.everySeconds,
      goalQor: draft.goalQor,
      status: "running",
      createdAt: now,
      nextAt: now,
      runs: 0,
      savedQor: "0",
      instruction: { text, signature, hash: mandateHash(text) },
    };
    await writePlans([plan, ...plans]);
    return plan;
  });
}

/** Re-checks a plan's signed instruction against the saver's key on chain. */
export async function verifyPlan(plan: Plan): Promise<void> {
  const owner = await ownerAccount();
  const header = plan.instruction.text.startsWith(LEGACY_HEADER)
    ? LEGACY_HEADER
    : PLAN_HEADER;
  await verifySaverSigned(
    header,
    plan.instruction.text,
    plan.instruction.signature,
    owner.cosmos,
  );
}

export type PlanAction = "pause" | "resume" | "stop";

/** Pausing or ending takes no signature: taking power away is always allowed. */
export async function changePlan(
  id: string,
  action: PlanAction,
  reason?: string,
): Promise<Plan> {
  let refusal: string | undefined;
  const plan = await updatePlan(id, (p) => {
    if (action === "pause") {
      if (p.status !== "running") refusal = "Only a running plan can pause";
      else {
        p.status = "paused";
        p.pausedReason = reason ?? "Paused by you";
      }
    } else if (action === "resume") {
      if (p.status === "running" || p.status === "completed")
        refusal = "This plan can't be resumed";
      else {
        p.status = "running";
        p.pausedReason = undefined;
        const now = new Date();
        if (new Date(p.nextAt) < now) p.nextAt = now.toISOString();
      }
    } else if (p.status === "running" || p.status === "paused") {
      p.status = "stopped";
      p.pausedReason = reason ?? "Ended by you";
    } else refusal = "This plan has already ended";
    return refusal ? false : undefined;
  });
  if (!plan) throw new Error("That plan doesn't exist");
  if (refusal) throw new Error(refusal);
  return plan;
}

/** Takes an ended plan off the list; its saves stay in the activity log. */
export function removePlan(id: string): Promise<boolean> {
  return serial(async () => {
    const plans = await readPlans();
    const next = plans.filter((p) => p.id !== id);
    if (next.length === plans.length) return false;
    await writePlans(next);
    return true;
  });
}

/** Ends every open plan at once, e.g. when the agent is revoked. */
export function stopAllPlans(reason: string): Promise<number> {
  return serial(async () => {
    const plans = await readPlans();
    let stopped = 0;
    for (const p of plans) {
      if (p.status !== "running" && p.status !== "paused") continue;
      p.status = "stopped";
      p.pausedReason = reason;
      stopped += 1;
    }
    if (stopped) await writePlans(plans);
    return stopped;
  });
}

/** Finds a plan by the name the saver used in chat: exact first, then a partial match. */
export function findPlan(plans: Plan[], name: string): Plan | Plan[] {
  const wanted = name.trim().toLowerCase();
  const exact = plans.filter((p) => p.name.toLowerCase() === wanted);
  if (exact.length === 1) return exact[0];
  const partial = plans.filter((p) => p.name.toLowerCase().includes(wanted));
  return partial.length === 1 ? partial[0] : partial.length ? partial : plans;
}
