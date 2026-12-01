import { fetchPqcStatus } from "@qorechain/sdk";
import { verifyMandate } from "@/lib/mandate";
import {
  DEPOSIT_SELECTOR,
  fetchAgentKey,
  fetchAgentRule,
} from "@/lib/qorechain/agent";
import { PAY_SELECTOR } from "@/lib/qorechain/autopay";
import { agentKey, ownerAccount, relayerAccount } from "@/lib/qorechain/keys";
import {
  balanceUqor,
  CHAIN_ID,
  DENOM,
  formatQor,
  parseQor,
  qoreTestnetEvm,
  REST,
} from "@/lib/qorechain/network";
import { totalSavedUqor } from "@/lib/qorechain/vault";
import { type ActivityEntry, type OwnerEvent, readState } from "@/lib/state";
import { syncReceives } from "@/lib/wallet";

// Read models for the app screens. Every chain read is guarded, so one slow endpoint never blanks a page.

async function guard<T>(label: string, read: Promise<T>): Promise<T | null> {
  try {
    return await read;
  } catch (err) {
    console.warn(
      `[overview] ${label}:`,
      err instanceof Error ? err.message : err,
    );
    return null;
  }
}

/** Today in UTC, the window the chain's daily cap counts in. */
function isTodayUtc(iso: string) {
  return iso.slice(0, 10) === new Date().toISOString().slice(0, 10);
}

/** What the agent moved today (UTC), from Autopilot's own log of allowed saves and payments. */
function spentTodayUqor(activity: ActivityEntry[]) {
  return activity
    .filter(
      (a) =>
        a.ok &&
        (a.action === "save" || a.action === "pay") &&
        a.amountQor &&
        isTodayUtc(a.at),
    )
    .reduce((sum, a) => sum + parseQor(a.amountQor ?? "0"), 0n);
}

/** Today's allowed saves against the signed daily cap, read from local state only. */
export async function dailyUse(): Promise<{
  savedTodayQor: string;
  dailyCapQor?: string;
}> {
  const { activity, mandate } = await readState();
  return {
    savedTodayQor: formatQor(spentTodayUqor(activity)),
    dailyCapQor: mandate?.rule.dailyCapQor,
  };
}

export type AgentState = "on" | "revoked" | "expired" | "off" | "unknown";

export interface RuleStatus {
  state: AgentState;
  /** ISO time the agent key stops working. */
  expiresAt?: string;
  perSaveCapQor?: string;
  dailyCapQor?: string;
  spentTodayQor: string;
  /** Share of the daily cap used today, 0 to 1. */
  dailyUsed: number;
  /** Every contract call the rule allows: `deposit()` on the vault, `pay()` on AutoPay. */
  allowedCalls: AllowedCall[];
  /** Display names of the denoms the rule lets the agent move. */
  assets: string[];
}

export interface AllowedCall {
  contract: string;
  fn: string;
  /** What the call is for, in the saver's words. */
  purpose: string;
}

const FUNCTIONS: Record<string, { fn: string; purpose: string }> = {
  [DEPOSIT_SELECTOR]: { fn: "deposit()", purpose: "Your savings vault" },
  [PAY_SELECTOR]: { fn: "pay()", purpose: "Only payees you approved" },
};

/** The rule as the chain stores it, plus today's use of it. */
export async function ruleStatus(
  activity?: ActivityEntry[],
): Promise<RuleStatus> {
  const [key, rule, log] = await Promise.all([
    guard("agent key", fetchAgentKey()),
    guard("spending rule", fetchAgentRule()),
    activity ?? readState().then((s) => s.activity),
  ]);
  const spent = spentTodayUqor(log);
  let state: AgentState = "unknown";
  if (key === undefined) state = "off";
  else if (key?.revoked) state = "revoked";
  else if (key && Number(key.expiryUnix) <= Date.now() / 1000)
    state = "expired";
  else if (key) state = "on";

  return {
    state,
    expiresAt: key
      ? new Date(Number(key.expiryUnix) * 1000).toISOString()
      : undefined,
    perSaveCapQor: rule ? formatQor(rule.perTxLimit) : undefined,
    dailyCapQor: rule ? formatQor(rule.dailyLimit) : undefined,
    spentTodayQor: formatQor(spent),
    dailyUsed: rule?.dailyLimit
      ? Math.min(1, Number(spent) / Number(rule.dailyLimit))
      : 0,
    allowedCalls: (rule?.allowedEvmCalls ?? []).map((call) => {
      const [contract, selector = ""] = call.split("/");
      const known = FUNCTIONS[selector];
      return {
        contract,
        fn: known?.fn ?? (selector || "any function"),
        purpose: known?.purpose ?? "A contract you allowed",
      };
    }),
    assets: (rule?.allowedDenoms ?? []).map((denom) =>
      denom === DENOM ? "QOR" : denom,
    ),
  };
}

export interface HomeOverview {
  vault?: string;
  walletQor: string | null;
  savedQor: string | null;
  rule: RuleStatus;
  recent: ActivityEntry[];
}

export async function homeOverview(): Promise<HomeOverview> {
  await guard("incoming transfers", syncReceives());
  const state = await readState();
  const owner = await ownerAccount();
  const [wallet, saved, rule] = await Promise.all([
    guard("wallet balance", balanceUqor(owner.cosmos)),
    state.vault ? guard("vault balance", totalSavedUqor(state.vault)) : null,
    ruleStatus(state.activity),
  ]);
  return {
    vault: state.vault,
    walletQor: wallet === null ? null : formatQor(wallet),
    savedQor: saved === null ? null : formatQor(saved),
    rule,
    recent: state.activity.slice(0, 5),
  };
}

/** Decoded size of a base64 signature, in bytes. */
const sizeOf = (b64: string) => Buffer.from(b64, "base64").length;

export interface MandateView {
  text: string;
  hash: string;
  linkTx: string;
  classicalBytes: number;
  pqBytes: number | null;
  /** Re-checked on every view against the ML-DSA-87 key registered on chain; null if the check could not run. */
  verified: boolean | null;
}

export interface RulesOverview {
  rule: RuleStatus;
  mandate: MandateView | null;
  /** The agent's key: an EVM address, the only key the rule binds. */
  agent: string;
}

export async function rulesOverview(): Promise<RulesOverview> {
  const state = await readState();
  const owner = await ownerAccount();
  const { mandate } = state;
  const [rule, verified] = await Promise.all([
    ruleStatus(state.activity),
    mandate
      ? verifyMandate(mandate.text, mandate.signature, owner.cosmos).then(
          () => true,
          (err: unknown) => {
            // A refused signature is a result; an unreachable endpoint is not.
            const message = err instanceof Error ? err.message : "";
            return /fetch|network|timeout|HTTP 5/i.test(message) ? null : false;
          },
        )
      : null,
  ]);
  return {
    rule,
    agent: agentKey().address,
    mandate: mandate
      ? {
          text: mandate.text,
          hash: mandate.rule.mandateHash,
          linkTx: mandate.rule.linkTx,
          classicalBytes: sizeOf(mandate.signature.classical.signature),
          pqBytes: mandate.signature.pq
            ? sizeOf(mandate.signature.pq.signature)
            : null,
          verified,
        }
      : null,
  };
}

/** Labels for the one-time setup transactions `npm run chain:setup` records. */
const SETUP_LABELS: Record<string, string> = {
  fundSaver: "Saver wallet funded",
  saverPqc: "ML-DSA-87 key registered",
  deployWindow: "Deploy window opened",
  deployVault: "Savings vault deployed",
  deployAutoPayWindow: "AutoPay deploy window opened",
  deployAutoPay: "AutoPay contract deployed",
};

export interface ActivityOverview {
  activity: ActivityEntry[];
  events: OwnerEvent[];
  setup: { label: string; txHash: string }[];
}

export async function activityOverview(): Promise<ActivityOverview> {
  await guard("incoming transfers", syncReceives());
  const state = await readState();
  return {
    activity: state.activity,
    events: state.events ?? [],
    setup: Object.entries(state.setupTxs).map(([key, txHash]) => ({
      label: SETUP_LABELS[key] ?? key,
      txHash,
    })),
  };
}

export interface ProfileOverview {
  saver: { cosmos: string; evm: string; pqc: boolean | null };
  relayer: { cosmos: string; pqc: boolean | null };
  agent: string;
  vault?: string;
  chainId: string;
  evmChainId: number;
  rule: RuleStatus;
}

export async function profileOverview(): Promise<ProfileOverview> {
  const [owner, relayer, state] = await Promise.all([
    ownerAccount(),
    relayerAccount(),
    readState(),
  ]);
  const [saverPqc, relayerPqc, rule] = await Promise.all([
    guard("saver pqc", fetchPqcStatus({ rest: REST, address: owner.cosmos })),
    guard(
      "relayer pqc",
      fetchPqcStatus({ rest: REST, address: relayer.account.address }),
    ),
    ruleStatus(state.activity),
  ]);
  return {
    saver: {
      cosmos: owner.cosmos,
      evm: owner.evm,
      pqc: saverPqc?.registered ?? null,
    },
    relayer: {
      cosmos: relayer.account.address,
      pqc: relayerPqc?.registered ?? null,
    },
    agent: agentKey().address,
    vault: state.vault,
    chainId: CHAIN_ID,
    evmChainId: qoreTestnetEvm.id,
    rule,
  };
}
