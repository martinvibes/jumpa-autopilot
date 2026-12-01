import type { ChatAttachment } from "@/lib/chat-attachments";

/** The rule the agent proposes in chat, before the saver signs it. Amounts are QOR strings. */
export interface RuleProposal {
  saveQor: string;
  perSaveCapQor: string;
  dailyCapQor: string;
  days: number;
}

/** A rule the saver signed and the chain stored. */
export interface LinkedRule extends RuleProposal {
  vault: string;
  agent: string;
  expiresAt: string;
  linkTx: string;
  /** sha256 of the signed mandate, also written to the link tx memo. */
  mandateHash: string;
  /** Explorer page of the link tx, filled in on the server. */
  explorer?: string;
}

/** What the chain said about one agent action. */
/** Every kind of money movement the app records. */
export type MoveKind =
  | "save" // agent: wallet to vault, through deposit()
  | "withdraw" // agent asked to withdraw; the rule never allows it
  | "top-up" // saver: wallet to vault, signed by the saver
  | "cash-out" // saver: vault back to the wallet
  | "send" // saver: wallet to another address
  | "receive"; // another address to the saver's wallet

/** Who started it: the agent from chat, on a schedule, from a smart trigger, or the saver. */
export type Trigger = "chat" | "schedule" | "automation" | "you";

export interface ActionResult {
  action: MoveKind;
  amountQor?: string;
  ok: boolean;
  txHash?: string;
  reason?: string;
  /** Explorer page of the tx, filled in on the server. */
  explorer?: string;
  /** The other side of a send or a receive. */
  counterparty?: string;
  /** The savings plan a scheduled save ran for. */
  plan?: { id: string; name: string };
  /** The smart trigger that started it. */
  automation?: { id: string; name: string };
}

/** One line of the history. */
export interface ActivityLog extends ActionResult {
  at: string;
  trigger?: Trigger;
}

export interface SavingsSnapshot {
  vault: string;
  savedQor: string;
  walletQor: string;
  rule?: LinkedRule;
  /** Explorer page of the vault, filled in on the server. */
  vaultExplorer?: string;
}

/** A savings plan the agent drafts; nothing runs until the saver signs it. */
export interface PlanProposal {
  name: string;
  amountQor: string;
  everySeconds: number;
  /** "every day", "every 6 hours". */
  every: string;
  /** Stop once this much is saved; absent for an open-ended plan. */
  goalQor?: string;
}

export type PlanStatus = "running" | "paused" | "stopped" | "completed";

/** A signed plan as the browser sees it. */
export interface PlanView extends PlanProposal {
  id: string;
  status: PlanStatus;
  createdAt: string;
  nextAt: string;
  runs: number;
  /** Allowed saves only. */
  savedQor: string;
  /** Share of the goal saved, 0 to 1; absent without a goal. */
  progress?: number;
  lastRunAt?: string;
  lastResult?: ActionResult;
  /** Why it is not running, in words the saver can act on. */
  pausedReason?: string;
  /** sha256 of the hybrid-signed instruction. */
  instructionHash: string;
}

/** The three smart triggers: sweep part of each payday, keep a floor, stop plans when the wallet runs low. */
export type AutomationKind = "sweep" | "floor" | "safety";

export type AutomationStatus = "running" | "paused" | "stopped";

/** A smart trigger the agent drafts; nothing runs until the saver signs it. */
export interface AutomationProposal {
  kind: AutomationKind;
  name: string;
  /** sweep: share of each incoming transfer saved, 1 to 100. */
  percent?: number;
  /** floor: QOR kept in the wallet; everything above it is saved. */
  floorQor?: string;
  /** safety: plans pause once the wallet drops below this. */
  belowQor?: string;
  /** "Saves 20% of each incoming transfer". */
  summary: string;
}

/** A signed smart trigger as the browser sees it. */
export interface AutomationView extends AutomationProposal {
  id: string;
  status: AutomationStatus;
  createdAt: string;
  /** floor and safety: when the wallet is read next. */
  nextCheckAt?: string;
  /** Saves attempted, or times the safety stop fired. */
  runs: number;
  /** Allowed saves only. */
  savedQor: string;
  lastRunAt?: string;
  lastResult?: ActionResult;
  /** The latest thing it did, in words, e.g. "Paused 2 plans". */
  lastNote?: string;
  /** What it did lately, newest first. */
  log?: { at: string; note: string }[];
  pausedReason?: string;
  /** sha256 of the hybrid-signed instruction. */
  instructionHash: string;
}

export type ChatItem =
  | { kind: "text"; text: string; reveal?: boolean }
  | { kind: "attachments"; items: ChatAttachment[]; transcript?: string }
  | { kind: "rule"; proposal: RuleProposal; linked?: LinkedRule }
  | { kind: "action"; result: ActionResult }
  | { kind: "savings"; snapshot: SavingsSnapshot }
  | { kind: "activity"; entries: ActivityLog[] }
  | { kind: "plan"; proposal: PlanProposal; started?: PlanView }
  | { kind: "plans"; plans: PlanView[] }
  | {
      kind: "automation";
      proposal: AutomationProposal;
      started?: AutomationView;
    }
  | { kind: "automations"; automations: AutomationView[] }
  | { kind: "revoked"; txHash: string; explorer: string };

export interface ChatEntry {
  id: string;
  role: "user" | "agent";
  items: ChatItem[];
}

/** What the browser sends: plain text turns, the model never sees cards. */
export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

/** "1500000" uqor → "1.5". */
export function qorFromUqor(uqor: string) {
  const padded = uqor.replace(/^0+/, "").padStart(7, "0");
  const whole = padded.slice(0, -6);
  const fraction = padded.slice(-6).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}

/** The chain's refusal in the saver's words; anything unrecognised passes through. */
export function plainReason(reason: string) {
  const perSave = reason.match(
    /per-tx limit (\d+)uqor exceeded(?: \(attempted (\d+)\))?/,
  );
  if (perSave) {
    const tried = perSave[2] ? ` (tried ${qorFromUqor(perSave[2])} QOR)` : "";
    return `Over your ${qorFromUqor(perSave[1])} QOR per-save cap${tried}`;
  }
  const daily = reason.match(
    /daily limit (\d+)uqor exceeded(?:: spent (\d+), remaining (\d+))?/,
  );
  if (daily) {
    const left = daily[3] ? `, ${qorFromUqor(daily[3])} QOR left today` : "";
    return `Over your ${qorFromUqor(daily[1])} QOR daily cap${left}`;
  }
  if (reason.includes("allowed_evm_calls")) {
    return "Your rule only lets the agent call deposit() on your vault";
  }
  if (reason.includes("expired")) return "The agent key has expired";
  if (reason.includes("revoked")) return "The agent key was revoked";
  if (/insufficient (funds|balance)/i.test(reason)) {
    return "Not enough QOR in your wallet";
  }
  if (/not found|no authenticator/i.test(reason)) {
    return "The agent key isn't linked to your account";
  }
  return reason.replace(/^./, (c) => c.toUpperCase());
}
