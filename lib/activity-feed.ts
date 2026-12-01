import type { DetailLine } from "@/components/ui/detail-list";
import { type MoveKind, plainReason } from "@/lib/chat";
import { shorten } from "@/lib/format";
import { agentKey, ownerAccount } from "@/lib/qorechain/keys";
import { explorerAddress, explorerTx } from "@/lib/qorechain/network";
import { type ActivityEntry, type OwnerEvent, readState } from "@/lib/state";

// Every move, rule change and setup tx as one list, shaped on the server so client rows only render.

export type FeedKind = MoveKind | OwnerEvent["kind"] | "setup";

/** Row colour: money in, money out, refused by the chain, a failed tx of yours, or a signed change. */
export type FeedTone = "in" | "out" | "refused" | "failed" | "owner";

export type FeedFilter =
  | "saves"
  | "payments"
  | "refused"
  | "sent"
  | "received"
  | "rules";

/** One line of the receipt. */
export type FeedDetail = DetailLine;

export interface FeedItem {
  id: string;
  kind: FeedKind;
  tone: FeedTone;
  title: string;
  subtitle: string;
  at?: string;
  /** Signed when money moved, e.g. "+0.5 QOR". */
  amount?: string;
  status: string;
  filters: FeedFilter[];
  /** The receipt's line under the amount. */
  outcome: string;
  refusal?: { plain: string; raw?: string };
  details: FeedDetail[];
  explorer?: string;
  /** Typed into the chat by "Ask Autopilot why". */
  ask?: string;
}

/** The addresses a receipt names. */
export interface FeedParties {
  wallet: string;
  vault?: string;
  agent: string;
}

export async function feedParties(): Promise<FeedParties> {
  const [owner, state] = await Promise.all([ownerAccount(), readState()]);
  return {
    wallet: owner.cosmos,
    vault: state.vault,
    agent: agentKey().address,
  };
}

/** The chain's refusal in a few words, for the row; the receipt carries the rest. */
export function refusalSummary(reason?: string): string {
  if (!reason) return "Refused by the chain";
  const autopay = reason.match(/^AutoPay (\w+)/)?.[1];
  if (autopay === "UnknownPayee") return "Payee not approved";
  if (autopay === "OverPayeeLimit") return "Over the payee's limit";
  if (autopay === "PayeeInactive") return "Payee removed";
  if (/per-tx limit/i.test(reason)) return "Over the per-tx cap";
  if (/daily limit/i.test(reason)) return "Over the daily cap";
  if (/allowed_evm_calls/i.test(reason)) return "Call outside your rule";
  if (/revoked/i.test(reason)) return "Agent key revoked";
  if (/expired/i.test(reason)) return "Agent key expired";
  if (/insufficient/i.test(reason)) return "Not enough QOR in the wallet";
  if (/execution reverted/i.test(reason)) return "A contract refused it";
  return reason.length > 48 ? `${reason.slice(0, 48)}…` : reason;
}

const MOVE: Record<
  MoveKind,
  {
    title: string;
    /** Signed by the agent's key, so the chain checks it against the rule. */
    agent: boolean;
    sign: "+" | "−";
    outcome: string;
    filters: FeedFilter[];
  }
> = {
  save: {
    title: "Save to vault",
    agent: true,
    sign: "+",
    outcome: "Saved to your vault",
    filters: ["saves"],
  },
  withdraw: {
    title: "Withdraw from vault",
    agent: true,
    sign: "−",
    outcome: "Withdrawn to your wallet",
    filters: [],
  },
  "top-up": {
    title: "Vault top-up",
    agent: false,
    sign: "+",
    outcome: "Added to your vault",
    filters: ["saves"],
  },
  "cash-out": {
    title: "Cash out",
    agent: false,
    sign: "−",
    outcome: "Back in your wallet",
    filters: [],
  },
  send: {
    title: "Sent QOR",
    agent: false,
    sign: "−",
    outcome: "Sent from your wallet",
    filters: ["sent"],
  },
  receive: {
    title: "Received QOR",
    agent: false,
    sign: "+",
    outcome: "Received in your wallet",
    filters: ["received"],
  },
  pay: {
    title: "Bill payment",
    agent: true,
    sign: "−",
    outcome: "Paid from your wallet",
    filters: ["payments"],
  },
};

const STARTED_BY = {
  chat: "Autopilot in chat",
  schedule: "Autopilot on schedule",
  automation: "A smart trigger",
  you: "You",
} as const;

const NETWORK: FeedDetail = { label: "Network", value: "QoreChain testnet" };

function hashDetail(txHash?: string): FeedDetail[] {
  return txHash
    ? [
        {
          label: "Transaction hash",
          value: shorten(txHash, 8, 6),
          copy: txHash,
          link: explorerTx(txHash),
        },
      ]
    : [];
}

function wallet(parties: FeedParties): FeedDetail {
  return { label: "", value: "Your wallet", copy: parties.wallet };
}

function vault(parties: FeedParties): FeedDetail {
  return parties.vault
    ? {
        label: "",
        value: "Savings vault",
        copy: parties.vault,
        link: explorerAddress(parties.vault),
      }
    : { label: "", value: "Savings vault" };
}

function other(address?: string): FeedDetail {
  return address
    ? {
        label: "",
        value: shorten(address, 8, 6),
        copy: address,
        link: explorerAddress(address),
      }
    : { label: "", value: "Another wallet" };
}

/** An approved payee: its name, with the address behind it. */
function payee(entry: ActivityEntry): FeedDetail {
  const wallet = entry.payee?.wallet;
  const name = entry.payee?.name ?? entry.counterparty ?? "A payee";
  return wallet && !/^0x0{40}$/i.test(wallet)
    ? { label: "", value: name, copy: wallet, link: explorerAddress(wallet) }
    : { label: "", value: name };
}

/** Where the money left and where it landed. */
function route(entry: ActivityEntry, parties: FeedParties): FeedDetail[] {
  const ends: Record<MoveKind, [FeedDetail, FeedDetail]> = {
    save: [wallet(parties), vault(parties)],
    "top-up": [wallet(parties), vault(parties)],
    withdraw: [vault(parties), wallet(parties)],
    "cash-out": [vault(parties), wallet(parties)],
    send: [wallet(parties), other(entry.counterparty)],
    receive: [other(entry.counterparty), wallet(parties)],
    pay: [wallet(parties), payee(entry)],
  };
  const [from, to] = ends[entry.action];
  return [
    { ...from, label: "From" },
    { ...to, label: "To" },
  ];
}

function subtitle(entry: ActivityEntry, refused: boolean): string {
  if (refused) return refusalSummary(entry.reason);
  const party = entry.counterparty ? shorten(entry.counterparty, 8, 4) : null;
  switch (entry.action) {
    case "save":
      if (entry.automation) return `Started by ${entry.automation.name}`;
      if (entry.trigger !== "schedule") return "By Autopilot";
      return entry.plan ? `On schedule · ${entry.plan.name}` : "On schedule";
    case "withdraw":
      return "Autopilot was asked";
    case "top-up":
      return "You → vault";
    case "cash-out":
      return "Vault → you";
    case "send":
      return party ? `To ${party}` : "To another wallet";
    case "receive":
      return party ? `From ${party}` : "From another wallet";
    case "pay": {
      const to = `To ${entry.counterparty ?? "a payee"}`;
      if (entry.trigger !== "schedule") return to;
      return entry.plan ? `${to} · ${entry.plan.name}` : `${to} · On schedule`;
    }
  }
}

function fromEntry(entry: ActivityEntry, parties: FeedParties): FeedItem {
  const move = MOVE[entry.action];
  const refused = !entry.ok && move.agent;
  const failed = !entry.ok && !move.agent;
  const qor = entry.amountQor ? `${entry.amountQor} QOR` : undefined;
  const tone: FeedTone = refused
    ? "refused"
    : failed
      ? "failed"
      : move.sign === "+"
        ? "in"
        : "out";
  const trigger = entry.trigger ?? (move.agent ? "chat" : "you");
  const verb =
    entry.action === "withdraw"
      ? "withdrawal"
      : entry.action === "pay"
        ? `payment to ${entry.counterparty ?? "a payee"}`
        : entry.action;

  return {
    // No index: new entries shift it, and notifications keep read state by id.
    id: `${entry.action}-${entry.at}-${entry.txHash ?? "local"}`,
    kind: entry.action,
    tone,
    title: move.title,
    subtitle: subtitle(entry, refused),
    at: entry.at,
    amount: qor && entry.ok ? `${move.sign}${qor}` : qor,
    status: refused
      ? "Refused by chain"
      : failed
        ? "Failed"
        : move.agent
          ? "Allowed"
          : "Completed",
    filters: entry.ok ? move.filters : [...move.filters, "refused"],
    outcome: refused
      ? "Your rule stopped the agent"
      : failed
        ? "This transaction did not go through"
        : move.outcome,
    refusal: entry.ok
      ? undefined
      : {
          plain: entry.reason
            ? plainReason(entry.reason, entry.action)
            : "The chain did not say why",
          raw: entry.reason,
        },
    details: [
      { label: "Type", value: move.title },
      { label: "Date", at: entry.at },
      ...(entry.action === "receive"
        ? []
        : [
            {
              label: "Started by",
              value: entry.automation?.name ?? STARTED_BY[trigger],
            },
          ]),
      ...(entry.plan ? [{ label: "Plan", value: entry.plan.name }] : []),
      ...(entry.action === "pay" && entry.payee && entry.payee.id > 0
        ? [{ label: "AutoPay payee", value: `#${entry.payee.id}` }]
        : []),
      ...(qor ? [{ label: "Amount", value: qor }] : []),
      ...route(entry, parties),
      ...hashDetail(entry.txHash),
      NETWORK,
    ],
    explorer: entry.txHash ? explorerTx(entry.txHash) : undefined,
    ask: refused
      ? `Why was my ${qor ? `${qor} ` : ""}${verb} refused?`
      : undefined,
  };
}

const EVENT: Record<OwnerEvent["kind"], { title: string; outcome: string }> = {
  linked: { title: "Agent linked", outcome: "Your rule is live on chain" },
  "rule-updated": {
    title: "Rule updated",
    outcome: "New limits enforced on chain",
  },
  revoked: {
    title: "Agent revoked",
    outcome: "The agent key can no longer act",
  },
  "payee-added": {
    title: "Payee approved",
    outcome: "The agent may now pay this payee",
  },
  "payee-updated": {
    title: "Payee limit changed",
    outcome: "AutoPay holds the new limit",
  },
  "payee-removed": {
    title: "Payee removed",
    outcome: "The agent can no longer pay this payee",
  },
};

function fromEvent(event: OwnerEvent, parties: FeedParties): FeedItem {
  const { title, outcome } = EVENT[event.kind];
  return {
    id: `${event.kind}-${event.at}-${event.txHash}`,
    kind: event.kind,
    tone: "owner",
    title,
    subtitle: "Signed by your wallet",
    at: event.at,
    status: "Signed",
    filters: ["rules"],
    outcome,
    details: [
      { label: "Type", value: title },
      { label: "Date", at: event.at },
      { label: "Signed by", value: "Your wallet", copy: parties.wallet },
      { label: "Signature", value: "Hybrid · ML-DSA-87" },
      {
        label: "Agent key",
        value: shorten(parties.agent, 6, 4),
        copy: parties.agent,
      },
      ...hashDetail(event.txHash),
      NETWORK,
    ],
    explorer: explorerTx(event.txHash),
  };
}

function fromSetup(label: string, txHash: string): FeedItem {
  return {
    id: `setup-${txHash}`,
    kind: "setup",
    tone: "owner",
    title: label,
    subtitle: "One-time chain setup",
    status: "Confirmed",
    filters: [],
    outcome: "Confirmed on chain",
    details: [
      { label: "Type", value: "One-time setup" },
      ...hashDetail(txHash),
      NETWORK,
    ],
    explorer: explorerTx(txHash),
  };
}

/** Moves and owner events newest first, then the undated setup txs. */
export function buildFeed({
  activity,
  events = [],
  setup = [],
  parties,
}: {
  activity: ActivityEntry[];
  events?: OwnerEvent[];
  setup?: { label: string; txHash: string }[];
  parties: FeedParties;
}): FeedItem[] {
  const dated = [
    ...activity.map((entry) => fromEntry(entry, parties)),
    ...events.map((event) => fromEvent(event, parties)),
  ].sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""));
  return [
    ...dated,
    ...setup.map(({ label, txHash }) => fromSetup(label, txHash)),
  ];
}
