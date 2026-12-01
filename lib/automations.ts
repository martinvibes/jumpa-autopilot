import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { MessageSignature } from "@qorechain/qoresign";
import type {
  ActionResult,
  AutomationKind,
  AutomationProposal,
  AutomationStatus,
  AutomationView,
} from "@/lib/chat";
import { mandateHash, signAsSaver, verifySaverSigned } from "@/lib/mandate";
import { fetchAgentLink } from "@/lib/qorechain/agent";
import { agentKey, ownerAccount } from "@/lib/qorechain/keys";
import { CHAIN_ID, formatQor, parseQor } from "@/lib/qorechain/network";
import { readState } from "@/lib/state";

// Smart triggers: the agent reacts to events, not the clock. The saver signs each one once; the
// runner (lib/automation-runner.ts) acts on it, and the chain still checks every save it makes.

const DIR = join(process.cwd(), ".data");
const FILE = join(DIR, "automations.json");

export const AUTOMATION_HEADER = "Jumpa Autopilot trigger v1";

/** How often the floor and the safety stop read the wallet. */
export const CHECK_SECONDS: Record<AutomationKind, number> = {
  sweep: 30,
  floor: 300,
  safety: 60,
};

/** Below this a save isn't worth the relayer's fee, so nothing is sent. */
export const MIN_SAVE_UQOR = 10_000n;

/** Sweeps remember this many transfers; older ones are behind `createdAt` anyway. */
const HANDLED_KEPT = 100;
const LOG_KEPT = 5;

/** Each template's own name, used in chat, receipts and the signed text. */
export const AUTOMATION_NAMES: Record<AutomationKind, string> = {
  sweep: "Payday sweep",
  floor: "Keep a floor",
  safety: "Safety stop",
};

export interface Automation {
  id: string;
  kind: AutomationKind;
  name: string;
  percent?: number;
  floorQor?: string;
  belowQor?: string;
  status: AutomationStatus;
  createdAt: string;
  /** floor and safety: the next wallet read. */
  nextCheckAt: string;
  runs: number;
  savedQor: string;
  lastRunAt?: string;
  lastResult?: ActionResult;
  lastNote?: string;
  pausedReason?: string;
  /** sweep: incoming tx hashes already handled, newest first, so none is swept twice. */
  handled?: string[];
  /** sweep: transfers before this are left alone; reset on resume, so a pause never catches up. */
  since?: string;
  /** safety: false once fired, until the wallet climbs back over the line. */
  armed?: boolean;
  /** safety: what each firing did, newest first. */
  log?: { at: string; note: string }[];
  /** The saver's hybrid-signed instruction, re-verified against the chain before every run. */
  instruction: { text: string; signature: MessageSignature; hash: string };
}

/** "Saves 20% of each incoming transfer". */
export function describeAutomation(
  a: Pick<AutomationProposal, "kind" | "percent" | "floorQor" | "belowQor">,
): string {
  switch (a.kind) {
    case "sweep":
      return `Saves ${a.percent}% of each incoming transfer`;
    case "floor":
      return `Keeps ${a.floorQor} QOR in your wallet, saves the rest`;
    case "safety":
      return `Pauses every plan if your wallet drops below ${a.belowQor} QOR`;
  }
}

/** What the browser needs, without the signature bytes. */
export function automationView(a: Automation): AutomationView {
  return {
    id: a.id,
    kind: a.kind,
    name: a.name,
    percent: a.percent,
    floorQor: a.floorQor,
    belowQor: a.belowQor,
    summary: describeAutomation(a),
    status: a.status,
    createdAt: a.createdAt,
    nextCheckAt: a.kind === "sweep" ? undefined : a.nextCheckAt,
    runs: a.runs,
    savedQor: a.savedQor,
    lastRunAt: a.lastRunAt,
    lastResult: a.lastResult,
    lastNote: a.lastNote,
    log: a.log,
    pausedReason: a.pausedReason,
    instructionHash: a.instruction.hash,
  };
}

const isMissing = (err: unknown) =>
  (err as NodeJS.ErrnoException)?.code === "ENOENT";

/** Write to a temp file and rename, so a reader never sees half a file. */
async function writeAutomations(list: Automation[]): Promise<void> {
  await mkdir(DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(list, null, 2)}\n`);
  await rename(tmp, FILE);
}

export async function readAutomations(): Promise<Automation[]> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as Automation[];
  } catch (err) {
    // Anything but a missing file is a real fault; never treat it as "no triggers".
    if (!isMissing(err)) throw err;
    return [];
  }
}

const queue = globalThis as typeof globalThis & {
  __autopilotAutomations?: Promise<unknown>;
};

/** Read-modify-write one at a time, so the runner and the saver never overwrite each other. */
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = (queue.__autopilotAutomations ?? Promise.resolve()).then(
    task,
    task,
  );
  queue.__autopilotAutomations = run.catch(() => undefined);
  return run;
}

/** Applies `change` to one trigger; returning false leaves the file untouched. */
export function updateAutomation(
  id: string,
  change: (a: Automation) => boolean | undefined,
): Promise<Automation | null> {
  return serial(async () => {
    const list = await readAutomations();
    const found = list.find((a) => a.id === id);
    if (!found) return null;
    if (change(found) === false) return found;
    await writeAutomations(list);
    return found;
  });
}

/** Keeps a short note of what a trigger just did. */
export function noteRun(a: Automation, at: string, note: string) {
  a.lastNote = note;
  a.log = [{ at, note }, ...(a.log ?? [])].slice(0, LOG_KEPT);
}

/** Marks a transfer as handled; true if it wasn't already. */
export function claimTransfer(a: Automation, hash: string): boolean {
  const key = hash.toUpperCase();
  const handled = a.handled ?? [];
  if (handled.includes(key)) return false;
  a.handled = [key, ...handled].slice(0, HANDLED_KEPT);
  return true;
}

/** Lets a transfer be tried again after a network fault. */
export function releaseTransfer(a: Automation, hash: string) {
  const key = hash.toUpperCase();
  a.handled = (a.handled ?? []).filter((h) => h !== key);
}

const newId = () => `a_${randomUUID().slice(0, 8)}`;

/** The lines that say what each trigger watches and does. */
function terms(d: AutomationProposal): string[] {
  const every = `checked every ${CHECK_SECONDS[d.kind]} seconds`;
  switch (d.kind) {
    case "sweep":
      return ["on: each incoming transfer", `save: ${d.percent}% of it`];
    case "floor":
      return [
        `on: wallet above ${d.floorQor} QOR, ${every}`,
        `save: everything above ${d.floorQor} QOR`,
      ];
    case "safety":
      return [
        `on: wallet below ${d.belowQor} QOR, ${every}`,
        "do: pause every running plan",
      ];
  }
}

function automationText(
  f: { account: string; agent: string; vault: string; id: string },
  d: AutomationProposal,
): string {
  return [
    AUTOMATION_HEADER,
    `chain: ${CHAIN_ID}`,
    `account: ${f.account}`,
    `agent: ${f.agent}`,
    `vault: ${f.vault}`,
    `trigger: ${d.name}`,
    `id: ${f.id}`,
    `kind: ${d.kind}`,
    ...terms(d),
    `issued: ${new Date().toISOString()}`,
  ].join("\n");
}

const isOpen = (a: Automation) =>
  a.status === "running" || a.status === "paused";

const KINDS: AutomationKind[] = ["sweep", "floor", "safety"];

/** Checks a draft; throws in words the saver can act on. Amounts are never sized to the cap. */
export async function validateAutomation(
  input: Omit<AutomationProposal, "name" | "summary">,
  existing?: Automation[],
): Promise<AutomationProposal> {
  const { kind } = input;
  if (!KINDS.includes(kind)) throw new Error("Pick one of the three triggers");
  const draft: AutomationProposal = {
    kind,
    name: AUTOMATION_NAMES[kind],
    summary: "",
  };

  if (kind === "sweep") {
    const percent = Math.round(Number(input.percent));
    if (!(percent >= 1 && percent <= 100))
      throw new Error("Pick a share between 1% and 100%");
    draft.percent = percent;
  } else {
    const raw = kind === "floor" ? input.floorQor : input.belowQor;
    let amount: bigint;
    try {
      amount = parseQor(String(raw ?? ""));
    } catch {
      throw new Error("Amounts go to at most 6 decimal places");
    }
    if (amount <= 0n) throw new Error("The amount must be above zero");
    if (kind === "floor") draft.floorQor = formatQor(amount);
    else draft.belowQor = formatQor(amount);
  }

  // Only the sweep and the floor save; the safety stop never touches the agent.
  if (kind !== "safety" && !(await readState()).mandate)
    throw new Error("Sign a savings rule before starting this trigger");

  const list = existing ?? (await readAutomations());
  if (list.some((a) => a.kind === kind && isOpen(a)))
    throw new Error(
      `You already have a ${AUTOMATION_NAMES[kind]}. End it first to set a new one.`,
    );

  return { ...draft, summary: describeAutomation(draft) };
}

/** The saver signs and starts a trigger. It looks at the wallet right away. */
export async function createAutomation(
  input: Omit<AutomationProposal, "name" | "summary">,
): Promise<Automation> {
  return serial(async () => {
    const list = await readAutomations();
    const draft = await validateAutomation(input, list);
    const { vault } = await readState();
    if (!vault) throw new Error("No vault yet. Run npm run chain:setup first.");
    if (draft.kind !== "safety" && !(await fetchAgentLink()))
      throw new Error(
        "Autopilot is off. Sign a rule in chat to link it again.",
      );

    const owner = await ownerAccount();
    const id = newId();
    const text = automationText(
      { account: owner.cosmos, agent: agentKey().address, vault, id },
      draft,
    );
    const signature = await signAsSaver(text);
    await verifySaverSigned(AUTOMATION_HEADER, text, signature, owner.cosmos);

    const now = new Date().toISOString();
    const automation: Automation = {
      id,
      kind: draft.kind,
      name: draft.name,
      percent: draft.percent,
      floorQor: draft.floorQor,
      belowQor: draft.belowQor,
      status: "running",
      createdAt: now,
      nextCheckAt: now,
      runs: 0,
      savedQor: "0",
      ...(draft.kind === "sweep" ? { handled: [], since: now } : {}),
      ...(draft.kind === "safety" ? { armed: true } : {}),
      instruction: { text, signature, hash: mandateHash(text) },
    };
    await writeAutomations([automation, ...list]);
    return automation;
  });
}

/** Re-checks a trigger's signed instruction against the saver's key on chain. */
export async function verifyAutomation(a: Automation): Promise<void> {
  const owner = await ownerAccount();
  await verifySaverSigned(
    AUTOMATION_HEADER,
    a.instruction.text,
    a.instruction.signature,
    owner.cosmos,
  );
}

export type AutomationAction = "pause" | "resume" | "stop";

/** Pausing or ending takes no signature: taking power away is always allowed. */
export async function changeAutomation(
  id: string,
  action: AutomationAction,
  reason?: string,
): Promise<Automation> {
  if (action === "resume") {
    const list = await readAutomations();
    const self = list.find((a) => a.id === id);
    if (
      self &&
      list.some((a) => a.id !== id && a.kind === self.kind && isOpen(a))
    )
      throw new Error(
        `You already have a ${self.name} on. End it first to resume this one.`,
      );
  }
  let refusal: string | undefined;
  const found = await updateAutomation(id, (a) => {
    if (action === "pause") {
      if (a.status !== "running") refusal = "Only a running trigger can pause";
      else {
        a.status = "paused";
        a.pausedReason = reason ?? "Paused by you";
      }
    } else if (action === "resume") {
      if (a.status === "running") refusal = "This trigger is already running";
      else {
        a.status = "running";
        a.pausedReason = undefined;
        const now = new Date().toISOString();
        a.nextCheckAt = now;
        if (a.kind === "sweep") a.since = now;
        if (a.kind === "safety") a.armed = true;
      }
    } else if (isOpen(a)) {
      a.status = "stopped";
      a.pausedReason = reason ?? "Ended by you";
    } else refusal = "This trigger has already ended";
    return refusal ? false : undefined;
  });
  if (!found) throw new Error("That trigger doesn't exist");
  if (refusal) throw new Error(refusal);
  return found;
}

/** Takes a trigger off the list; its saves stay in the activity log. */
export function removeAutomation(id: string): Promise<boolean> {
  return serial(async () => {
    const list = await readAutomations();
    const next = list.filter((a) => a.id !== id);
    if (next.length === list.length) return false;
    await writeAutomations(next);
    return true;
  });
}

/** Ends every open trigger at once, e.g. when the agent is revoked. */
export function stopAllAutomations(reason: string): Promise<number> {
  return serial(async () => {
    const list = await readAutomations();
    let stopped = 0;
    for (const a of list) {
      if (!isOpen(a)) continue;
      a.status = "stopped";
      a.pausedReason = reason;
      stopped += 1;
    }
    if (stopped) await writeAutomations(list);
    return stopped;
  });
}

/** Finds a trigger by what the saver called it in chat: its kind, its name, or part of it. */
export function findAutomation(
  list: Automation[],
  name: string,
): Automation | Automation[] {
  const wanted = name.trim().toLowerCase();
  const exact = list.filter(
    (a) => a.kind === wanted || a.name.toLowerCase() === wanted,
  );
  if (exact.length === 1) return exact[0];
  const partial = list.filter(
    (a) =>
      a.name.toLowerCase().includes(wanted) ||
      wanted.includes(a.name.toLowerCase()) ||
      wanted.includes(a.kind),
  );
  return partial.length === 1 ? partial[0] : partial.length ? partial : list;
}
