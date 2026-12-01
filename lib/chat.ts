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
}

/** What the chain said about one agent action. */
export interface ActionResult {
  action: "save" | "withdraw";
  amountQor?: string;
  ok: boolean;
  txHash?: string;
  reason?: string;
}

export interface SavingsSnapshot {
  vault: string;
  savedQor: string;
  walletQor: string;
  rule?: LinkedRule;
}

export type ChatItem =
  | { kind: "text"; text: string; reveal?: boolean }
  | { kind: "rule"; proposal: RuleProposal; linked?: LinkedRule }
  | { kind: "action"; result: ActionResult }
  | { kind: "savings"; snapshot: SavingsSnapshot };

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
