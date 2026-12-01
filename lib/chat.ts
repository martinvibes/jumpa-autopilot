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
export interface ActionResult {
  action: "save" | "withdraw";
  amountQor?: string;
  ok: boolean;
  txHash?: string;
  reason?: string;
  /** Explorer page of the tx, filled in on the server. */
  explorer?: string;
}

/** One line of the agent's history. */
export interface ActivityLog extends ActionResult {
  at: string;
  trigger?: "chat" | "schedule";
}

export interface SavingsSnapshot {
  vault: string;
  savedQor: string;
  walletQor: string;
  rule?: LinkedRule;
  /** Explorer page of the vault, filled in on the server. */
  vaultExplorer?: string;
}

export type ChatItem =
  | { kind: "text"; text: string; reveal?: boolean }
  | { kind: "attachments"; items: ChatAttachment[]; transcript?: string }
  | { kind: "rule"; proposal: RuleProposal; linked?: LinkedRule }
  | { kind: "action"; result: ActionResult }
  | { kind: "savings"; snapshot: SavingsSnapshot }
  | { kind: "activity"; entries: ActivityLog[] };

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
  const daily = reason.match(/daily limit (\d+)uqor/);
  if (daily) return `Over your ${qorFromUqor(daily[1])} QOR daily cap`;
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
