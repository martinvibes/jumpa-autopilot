import type { UnifiedAccount } from "@qorechain/sdk";
import { evmToQor, isValidBech32, isValidEvmAddress } from "@qorechain/sdk";
import type { Hex } from "viem";
import type { ActionResult } from "@/lib/chat";
import { isPublicDemo } from "@/lib/public-demo";
import {
  feeUqor,
  OWNER_GAS,
  SEND_FEE_UQOR,
  SEND_GAS,
  VAULT_FEE_UQOR,
} from "@/lib/qorechain/fees";
import { ownerAccount } from "@/lib/qorechain/keys";
import {
  balanceUqor,
  DENOM,
  explorerTx,
  formatQor,
  parseQor,
  REST,
} from "@/lib/qorechain/network";
import { ownerBroadcast } from "@/lib/qorechain/owner";
import {
  ownerDeposit,
  ownerWithdraw,
  totalSavedUqor,
} from "@/lib/qorechain/vault";
import {
  type ActivityEntry,
  logActivity,
  readState,
  writeState,
} from "@/lib/state";

// The saver moving money themselves: send, top up the vault, cash out. Every move
// is hybrid-signed by the saver's wallet and logged with trigger "you", which keeps
// it out of the agent's daily spend.

/** A request the saver can fix: shown as-is, and nothing reached the chain. */
export class WalletError extends Error {}

/** The chain refused or never answered; the message is already in the saver's words. */
export class MoveFailedError extends Error {}

/** What a completed move returns to the screen. */
export interface MoveOutcome {
  result: ActionResult;
  /** What the saver actually paid in fees. */
  feeQor: string;
}

function parseAmount(amountQor: unknown): bigint {
  if (typeof amountQor !== "string" || !amountQor.trim())
    throw new WalletError("Enter an amount");
  let amount: bigint;
  try {
    amount = parseQor(amountQor);
  } catch {
    throw new WalletError("Amounts go to at most 6 decimal places");
  }
  if (amount <= 0n) throw new WalletError("Enter an amount greater than 0");
  return amount;
}

/** A qor1 address, or a 0x one mapped to qor1 the way this wallet's own keys map. */
async function resolveRecipient(
  raw: unknown,
  owner: UnifiedAccount,
): Promise<string> {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value) throw new WalletError("Enter the address you are sending to");

  let address: string;
  if (isValidEvmAddress(value)) {
    // The chain derives both forms from one key; refuse if our mapping ever disagrees.
    if (evmToQor(owner.evm) !== owner.cosmos)
      throw new WalletError(
        "0x addresses can't be converted safely right now. Paste the qor1 address instead.",
      );
    address = evmToQor(value);
  } else if (isValidBech32(value, "qor")) {
    address = value;
  } else {
    throw new WalletError(
      "That isn't a QoreChain address. It starts with qor1 or 0x.",
    );
  }

  if (address === owner.cosmos)
    throw new WalletError("That's your own wallet. Pick another address.");
  const { vault } = await readState();
  if (vault && address === evmToQor(vault))
    throw new WalletError(
      "That's your savings vault. Use Top up to move money into it.",
    );
  return address;
}

/** Chain and network errors, in words for the saver. */
function friendly(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (/insufficient (funds|fee)|smaller than/i.test(message))
    return "Your wallet doesn't hold enough QOR for this and its fee.";
  if (/out of gas/i.test(message))
    return "The network ran out of gas for this move. Nothing was sent; try again.";
  if (/timeout|timed out|fetch failed|ECONN|socket/i.test(message))
    return "The network didn't answer in time. Check Activity before trying again.";
  return "The chain didn't accept this move. Nothing left your wallet except any fee.";
}

/** Logs a chain failure, then raises it for the route. */
async function failed(
  action: ActionResult["action"],
  amount: bigint,
  err: unknown,
  counterparty?: string,
): Promise<never> {
  console.error(`[wallet] ${action}`, err);
  const reason = friendly(err);
  await logActivity(
    { action, amountQor: formatQor(amount), ok: false, reason, counterparty },
    "you",
  );
  throw new MoveFailedError(reason);
}

/** Send QOR from the saver's wallet to another QoreChain address. */
export async function sendQor(input: {
  to: unknown;
  amountQor: unknown;
}): Promise<MoveOutcome> {
  if (isPublicDemo())
    throw new WalletError(
      "Sending is turned off in the public demo, so the shared wallet stays funded for every visitor",
    );
  const owner = await ownerAccount();
  const amount = parseAmount(input.amountQor);
  const to = await resolveRecipient(input.to, owner);

  const wallet = await balanceUqor(owner.cosmos);
  const max = wallet > SEND_FEE_UQOR ? wallet - SEND_FEE_UQOR : 0n;
  if (amount > max)
    throw new WalletError(
      `You can send up to ${formatQor(max)} QOR. ${formatQor(SEND_FEE_UQOR)} QOR stays back for the network fee.`,
    );

  let txHash: string;
  try {
    const res = await ownerBroadcast(
      [
        {
          typeUrl: "/cosmos.bank.v1beta1.MsgSend",
          value: {
            fromAddress: owner.cosmos,
            toAddress: to,
            amount: [{ denom: DENOM, amount: amount.toString() }],
          },
        },
      ],
      { gas: SEND_GAS },
    );
    txHash = res.transactionHash;
  } catch (err) {
    return failed("send", amount, err, to);
  }

  const result: ActionResult = {
    action: "send",
    amountQor: formatQor(amount),
    ok: true,
    txHash,
    explorer: explorerTx(txHash),
    counterparty: to,
  };
  await logActivity(result, "you");
  return { result, feeQor: formatQor(SEND_FEE_UQOR) };
}

async function vaultOf(): Promise<Hex> {
  const { vault } = await readState();
  if (!vault)
    throw new WalletError("No vault yet. Run npm run chain:setup first.");
  return vault;
}

/** The saver moves QOR from the wallet into the vault, outside the agent's rule. */
export async function topUpVault(input: {
  amountQor: unknown;
}): Promise<MoveOutcome> {
  const owner = await ownerAccount();
  const amount = parseAmount(input.amountQor);
  const vault = await vaultOf();

  const wallet = await balanceUqor(owner.cosmos);
  const max = wallet > VAULT_FEE_UQOR ? wallet - VAULT_FEE_UQOR : 0n;
  if (amount > max)
    throw new WalletError(
      `You can top up to ${formatQor(max)} QOR. About ${formatQor(VAULT_FEE_UQOR)} QOR stays back for fees.`,
    );

  let move: Awaited<ReturnType<typeof ownerDeposit>>;
  try {
    move = await ownerDeposit(vault, amount);
  } catch (err) {
    return failed("top-up", amount, err, vault);
  }
  return settle("top-up", amount, vault, move);
}

/** The saver takes QOR out of the vault back to the wallet. Only the saver can. */
export async function cashOut(input: {
  amountQor: unknown;
}): Promise<MoveOutcome> {
  const owner = await ownerAccount();
  const amount = parseAmount(input.amountQor);
  const vault = await vaultOf();

  const [saved, wallet] = await Promise.all([
    totalSavedUqor(vault),
    balanceUqor(owner.cosmos),
  ]);
  if (amount > saved)
    throw new WalletError(`You have ${formatQor(saved)} QOR saved.`);
  if (wallet < VAULT_FEE_UQOR)
    throw new WalletError(
      `Cashing out costs about ${formatQor(VAULT_FEE_UQOR)} QOR in fees, paid from your wallet. Deposit some QOR first.`,
    );

  let move: Awaited<ReturnType<typeof ownerWithdraw>>;
  try {
    move = await ownerWithdraw(vault, amount);
  } catch (err) {
    return failed("cash-out", amount, err, vault);
  }
  return settle("cash-out", amount, vault, move);
}

/** Records a finished vault move and prices it: the window's fee plus the EVM call's. */
async function settle(
  action: "top-up" | "cash-out",
  amount: bigint,
  vault: Hex,
  move: { txHash: Hex; ok: boolean; evmFeeUqor: bigint },
): Promise<MoveOutcome> {
  const result: ActionResult = {
    action,
    amountQor: formatQor(amount),
    ok: move.ok,
    txHash: move.txHash,
    explorer: explorerTx(move.txHash),
    counterparty: vault,
    ...(move.ok ? {} : { reason: "The vault reverted the call." }),
  };
  await logActivity(result, "you");
  if (!move.ok) throw new MoveFailedError(result.reason);
  return {
    result,
    feeQor: formatQor(feeUqor(OWNER_GAS) + move.evmFeeUqor),
  };
}

/** Re-read the chain at most this often for incoming transfers. */
const SYNC_EVERY_MS = 30_000;
const syncClock = globalThis as { __autopilotReceivesAt?: number };

interface TxSearch {
  tx_responses?: {
    txhash: string;
    code: number;
    timestamp: string;
    tx?: {
      body?: {
        messages?: {
          "@type": string;
          from_address?: string;
          to_address?: string;
          amount?: { denom: string; amount: string }[];
        }[];
      };
    };
  }[];
}

/**
 * Records bank transfers into the saver's wallet as `receive` entries. Throttled
 * and deduped by tx hash, so the screens can call it on every render.
 */
export async function syncReceives(): Promise<number> {
  const now = Date.now();
  if (now - (syncClock.__autopilotReceivesAt ?? 0) < SYNC_EVERY_MS) return 0;
  syncClock.__autopilotReceivesAt = now;

  const owner = await ownerAccount();
  const query = encodeURIComponent(`transfer.recipient='${owner.cosmos}'`);
  const res = await fetch(
    `${REST}/cosmos/tx/v1beta1/txs?query=${query}&order_by=ORDER_BY_DESC&limit=20`,
    { cache: "no-store", signal: AbortSignal.timeout(5_000) },
  );
  if (!res.ok) throw new Error(`tx search returned ${res.status}`);
  const { tx_responses = [] } = (await res.json()) as TxSearch;

  const found: ActivityEntry[] = [];
  for (const tx of tx_responses) {
    if (tx.code !== 0) continue;
    const sends = (tx.tx?.body?.messages ?? []).filter(
      (m) =>
        m["@type"] === "/cosmos.bank.v1beta1.MsgSend" &&
        m.to_address === owner.cosmos &&
        m.from_address !== owner.cosmos,
    );
    if (!sends.length) continue;
    const amount = sends
      .flatMap((m) => m.amount ?? [])
      .filter((coin) => coin.denom === DENOM)
      .reduce((sum, coin) => sum + BigInt(coin.amount), 0n);
    if (amount <= 0n) continue;
    found.push({
      at: tx.timestamp,
      action: "receive",
      amountQor: formatQor(amount),
      ok: true,
      txHash: tx.txhash,
      explorer: explorerTx(tx.txhash),
      counterparty: sends[0].from_address,
    });
  }

  // Read state only now, so the write races as little as possible with a move being logged.
  const state = await readState();
  const known = new Set(
    [
      ...state.activity.map((entry) => entry.txHash),
      ...Object.values(state.setupTxs),
    ]
      .filter(Boolean)
      .map((hash) => String(hash).toUpperCase()),
  );
  const fresh = found.filter(
    (entry) => !known.has(String(entry.txHash).toUpperCase()),
  );
  if (!fresh.length) return 0;

  state.activity = [...state.activity, ...fresh].sort(
    (a, b) => Date.parse(b.at) - Date.parse(a.at),
  );
  await writeState(state);
  return fresh.length;
}

/** Someone the saver has moved money with, for the send screen's recent list. */
export interface RecentContact {
  address: string;
  /** "You sent 0.1 QOR", "Sent you 30 QOR". */
  last: string;
}

export interface WalletView {
  address: string;
  evmAddress: string;
  walletQor: string | null;
  savedQor: string | null;
  vault?: string;
  /** The most each move allows once its fee is held back. */
  maxSendQor: string;
  maxTopUpQor: string;
  sendFeeQor: string;
  vaultFeeQor: string;
  recents: RecentContact[];
}

const minus = (a: bigint, b: bigint) => (a > b ? a - b : 0n);

/** Everything the money screens print: balances, fee-aware limits and recent contacts. */
export async function walletView(): Promise<WalletView> {
  const [owner, state] = await Promise.all([ownerAccount(), readState()]);
  const [wallet, saved] = await Promise.all([
    balanceUqor(owner.cosmos).catch(() => null),
    state.vault ? totalSavedUqor(state.vault).catch(() => null) : null,
  ]);

  const recents: RecentContact[] = [];
  for (const entry of state.activity) {
    const address = entry.counterparty;
    if (!entry.ok || !address) continue;
    if (entry.action !== "send" && entry.action !== "receive") continue;
    if (recents.some((r) => r.address === address)) continue;
    recents.push({
      address,
      last:
        entry.action === "send"
          ? `You sent ${entry.amountQor} QOR`
          : `Sent you ${entry.amountQor} QOR`,
    });
    if (recents.length === 5) break;
  }

  return {
    address: owner.cosmos,
    evmAddress: owner.evm,
    walletQor: wallet === null ? null : formatQor(wallet),
    savedQor: saved === null ? null : formatQor(saved),
    vault: state.vault,
    maxSendQor: formatQor(minus(wallet ?? 0n, SEND_FEE_UQOR)),
    maxTopUpQor: formatQor(minus(wallet ?? 0n, VAULT_FEE_UQOR)),
    sendFeeQor: formatQor(SEND_FEE_UQOR),
    vaultFeeQor: formatQor(VAULT_FEE_UQOR),
    recents,
  };
}
