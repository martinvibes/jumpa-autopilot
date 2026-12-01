import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { MessageSignature } from "@qorechain/qoresign";
import type { ActionResult, LinkedRule, Trigger } from "@/lib/chat";

// Local record of what setup deployed and what the agent did; .data/ is gitignored.
const DIR = join(process.cwd(), ".data");
const FILE = join(DIR, "state.json");

export interface ActivityEntry extends ActionResult {
  at: string;
  /** Absent on entries written before scheduled saves existed. */
  trigger?: Trigger;
}

/** Something the saver's own wallet signed: linking the agent, changing its rule, revoking it. */
export interface OwnerEvent {
  at: string;
  kind:
    | "linked"
    | "rule-updated"
    | "revoked"
    | "payee-added"
    | "payee-updated"
    | "payee-removed";
  txHash: string;
}

export interface AppState {
  vault?: `0x${string}`;
  /** The saver's AutoPay contract: approved payees the agent may pay. */
  autopay?: `0x${string}`;
  /** The saver's signed instruction the agent verified and acts under. */
  mandate?: { text: string; signature: MessageSignature; rule: LinkedRule };
  setupTxs: Record<string, string>;
  activity: ActivityEntry[];
  /** Absent in state files written before owner events were recorded. */
  events?: OwnerEvent[];
}

export async function readState(): Promise<AppState> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as AppState;
  } catch {
    return { setupTxs: {}, activity: [] };
  }
}

export async function writeState(state: AppState): Promise<void> {
  await mkdir(DIR, { recursive: true });
  await writeFile(FILE, `${JSON.stringify(state, null, 2)}\n`);
}

export async function logActivity(
  result: ActionResult,
  trigger: ActivityEntry["trigger"] = "chat",
): Promise<void> {
  const state = await readState();
  state.activity.unshift({ at: new Date().toISOString(), trigger, ...result });
  await writeState(state);
}

export async function logEvent(
  kind: OwnerEvent["kind"],
  txHash: string,
): Promise<void> {
  const state = await readState();
  state.events = [
    { at: new Date().toISOString(), kind, txHash },
    ...(state.events ?? []),
  ];
  await writeState(state);
}
