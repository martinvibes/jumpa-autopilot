import type { Hex } from "viem";
import { stopAllAutomations } from "@/lib/automations";
import type {
  ActionResult,
  LinkedRule,
  RuleProposal,
  SavingsSnapshot,
  Trigger,
} from "@/lib/chat";
import {
  mandateHash,
  mandateText,
  signMandate,
  verifyMandate,
} from "@/lib/mandate";
import { stopAllPlans } from "@/lib/plans";
import { assertOwnerActionsOpen } from "@/lib/public-demo";
import {
  agentExecute,
  fetchAgentLink,
  linkAgentMsgs,
  revokeAgentMsg,
} from "@/lib/qorechain/agent";
import { payCalldata, payRevertName } from "@/lib/qorechain/autopay";
import { agentKey, ownerAccount } from "@/lib/qorechain/keys";
import {
  balanceUqor,
  formatQor,
  parseQor,
  WEI_PER_UQOR,
} from "@/lib/qorechain/network";
import { ownerBroadcast } from "@/lib/qorechain/owner";
import {
  depositCalldata,
  totalSavedUqor,
  withdrawCalldata,
} from "@/lib/qorechain/vault";
import { logActivity, logEvent, readState, writeState } from "@/lib/state";

async function vaultAddress() {
  const { vault } = await readState();
  if (!vault) throw new Error("No vault yet. Run npm run chain:setup first.");
  return vault;
}

/** Checks a proposal is well formed. Whether a save fits is the chain's call, not ours. */
export function normaliseProposal(p: RuleProposal): RuleProposal {
  for (const v of [p.saveQor, p.perSaveCapQor, p.dailyCapQor]) {
    if (parseQor(v) <= 0n) throw new Error("Amounts must be above zero");
  }
  const days = Math.round(Number(p.days));
  if (!(days >= 1 && days <= 30)) throw new Error("Pick between 1 and 30 days");
  return { ...p, days };
}

/**
 * The saver approves a rule: their wallet signs the mandate (secp256k1 + ML-DSA-87),
 * the agent verifies it against the key on chain, then the wallet links the agent
 * key with the matching spending rule. The mandate hash rides in the tx memo.
 */
export async function approveRule(input: RuleProposal): Promise<LinkedRule> {
  assertOwnerActionsOpen("Changing the rule");
  const proposal = normaliseProposal(input);
  const vault = await vaultAddress();
  const { autopay } = await readState();
  const owner = await ownerAccount();
  const agent = agentKey().address;
  const existing = await fetchAgentLink();
  const expiryUnix = existing
    ? Number(existing.expiryUnix)
    : Math.floor(Date.now() / 1000) + proposal.days * 86_400;

  const text = mandateText({
    ...proposal,
    account: owner.cosmos,
    agent,
    vault,
    autopay,
    expiryUnix,
  });
  const signature = await signMandate(text);
  await verifyMandate(text, signature, owner.cosmos);
  const hash = mandateHash(text);

  const msgs = await linkAgentMsgs({
    vault,
    autopay,
    perTxLimit: parseQor(proposal.perSaveCapQor),
    dailyLimit: parseQor(proposal.dailyCapQor),
    expiryUnix,
  });
  // A key that is already linked keeps its link; only the rule is replaced.
  const toSend = existing
    ? msgs.filter((m) => m.typeUrl.endsWith("MsgUpdateSpendingRules"))
    : msgs;
  const res = await ownerBroadcast(toSend, {
    memo: `jumpa-autopilot mandate ${hash}`,
  });

  const rule: LinkedRule = {
    ...proposal,
    vault,
    autopay,
    agent,
    expiresAt: new Date(expiryUnix * 1000).toISOString(),
    linkTx: res.transactionHash,
    mandateHash: hash,
  };
  const state = await readState();
  state.mandate = { text, signature, rule };
  await writeState(state);
  await logEvent(existing ? "rule-updated" : "linked", res.transactionHash);
  return rule;
}

/** The kill switch: the saver's wallet revokes the agent key on chain, effective next block. */
export async function revokeAgent(): Promise<{ txHash: string }> {
  assertOwnerActionsOpen("Revoking the agent");
  if (!(await fetchAgentLink())) throw new Error("Autopilot is already off");
  const res = await ownerBroadcast([await revokeAgentMsg()], {
    memo: "jumpa-autopilot revoke",
  });
  await logEvent("revoked", res.transactionHash);
  // Plans and smart triggers would only collect refusals from here on.
  await stopAllPlans("Stopped when you revoked the agent");
  await stopAllAutomations("Stopped when you revoked the agent");
  return { txHash: res.transactionHash };
}

/** The agent acts only under a mandate it has verified. */
async function requireMandate() {
  const { mandate } = await readState();
  if (!mandate) throw new Error("There is no signed savings rule yet");
  const owner = await ownerAccount();
  await verifyMandate(mandate.text, mandate.signature, owner.cosmos);
  return mandate;
}

/** Other writers share the relayer, so one clash on its sequence or the auth nonce gets one retry. */
const CLASH =
  /sequence mismatch|incorrect account sequence|invalid nonce|nonce mismatch/i;

async function executeWithRetry(
  call: Parameters<typeof agentExecute>[0],
): ReturnType<typeof agentExecute> {
  try {
    const outcome = await agentExecute(call);
    return !outcome.ok && CLASH.test(outcome.reason ?? "")
      ? agentExecute(call)
      : outcome;
  } catch (err) {
    if (CLASH.test(err instanceof Error ? err.message : String(err)))
      return agentExecute(call);
    throw err;
  }
}

export async function saveNow(
  amountQor: string,
  trigger: Trigger = "chat",
  /** The plan, or the smart trigger, the save runs for. */
  source?: { id: string; name: string },
): Promise<ActionResult> {
  await requireMandate();
  const vault = await vaultAddress();
  const amount = parseQor(amountQor);
  const outcome = await executeWithRetry({
    to: vault,
    data: depositCalldata(),
    valueWei: amount * WEI_PER_UQOR,
  });
  const result: ActionResult = {
    action: "save",
    amountQor: formatQor(amount),
    ok: outcome.ok,
    txHash: outcome.txHash,
    reason: outcome.reason,
    ...(source
      ? { [trigger === "automation" ? "automation" : "plan"]: source }
      : {}),
  };
  await logActivity(result, trigger);
  return result;
}

/** The agent pays an approved payee through AutoPay; the contract and the chain both check it. */
export async function payNow(
  payee: NonNullable<ActionResult["payee"]>,
  amountQor: string,
  trigger: Trigger = "chat",
  plan?: ActionResult["plan"],
): Promise<ActionResult> {
  await requireMandate();
  const { autopay } = await readState();
  if (!autopay)
    throw new Error("No AutoPay contract yet. Run npm run chain:setup first.");
  const amount = parseQor(amountQor);
  const valueWei = amount * WEI_PER_UQOR;
  const outcome = await executeWithRetry({
    to: autopay,
    data: payCalldata(payee.id),
    valueWei,
  });
  // A contract refusal arrives as a bare revert; name the AutoPay error that caused it.
  if (!outcome.ok && /reverted/i.test(outcome.reason ?? "")) {
    const owner = await ownerAccount();
    const error = await payRevertName(
      autopay,
      owner.evm as Hex,
      payee.id,
      valueWei,
    );
    if (error) outcome.reason = `AutoPay ${error}: ${outcome.reason}`;
  }
  const result: ActionResult = {
    action: "pay",
    amountQor: formatQor(amount),
    ok: outcome.ok,
    txHash: outcome.txHash,
    reason: outcome.reason,
    counterparty: payee.name,
    payee,
    ...(plan ? { plan } : {}),
  };
  await logActivity(result, trigger);
  return result;
}

/** The rule never allows this; the agent still tries so the chain's refusal is on record. */
export async function attemptWithdraw(
  amountQor: string,
): Promise<ActionResult> {
  await requireMandate();
  const vault = await vaultAddress();
  const amount = parseQor(amountQor);
  const outcome = await agentExecute({
    to: vault,
    data: withdrawCalldata(amount * WEI_PER_UQOR),
    valueWei: 0n,
  });
  const result: ActionResult = {
    action: "withdraw",
    amountQor: formatQor(amount),
    ok: outcome.ok,
    txHash: outcome.txHash,
    reason: outcome.reason,
  };
  await logActivity(result);
  return result;
}

export async function savingsSnapshot(): Promise<SavingsSnapshot> {
  const vault = await vaultAddress();
  const owner = await ownerAccount();
  const [saved, wallet, state, link] = await Promise.all([
    totalSavedUqor(vault),
    balanceUqor(owner.cosmos),
    readState(),
    fetchAgentLink(),
  ]);
  return {
    vault,
    savedQor: formatQor(saved),
    walletQor: formatQor(wallet),
    rule: link ? state.mandate?.rule : undefined,
  };
}
