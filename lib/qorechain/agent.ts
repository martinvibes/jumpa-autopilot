import {
  buildMetaMaskExecuteEvm,
  decodeAuthenticatorExecutions,
  type Eip1193Provider,
  type EncodeObject,
  fetchAuthenticators,
  fetchAuthNonce,
  fetchSpendingRules,
  linkAuthenticatorMsgs,
  QoreTxError,
  resolveEvmAuthDigestVersion,
  revokeAuthenticatorMsg,
  signAuthenticatorLinkEip191,
} from "@qorechain/sdk";
import { type Hex, hexToBytes, toFunctionSelector } from "viem";
import { PAY_SELECTOR } from "./autopay";
import { agentKey, agentPrivateKey, ownerAccount } from "./keys";
import { CHAIN_ID, DENOM, REST } from "./network";
import { relayer } from "./relayer";

export const DEPOSIT_SELECTOR = toFunctionSelector("deposit()");
export const WITHDRAW_SELECTOR = toFunctionSelector("withdraw(uint256)");
export const AGENT_LABEL = "jumpa-autopilot";

/** What the saver agrees the agent may do. Limits are in uqor. */
export interface AgentRule {
  vault: Hex;
  /** When set, the agent may also call pay(uint256) on the saver's AutoPay contract. */
  autopay?: Hex;
  perTxLimit: bigint;
  dailyLimit: bigint;
  expiryUnix: number;
}

/** The contract calls the rule allows, as the chain stores them: `contract/selector`. */
export function allowedCalls(rule: Pick<AgentRule, "vault" | "autopay">) {
  const calls = [`${rule.vault.toLowerCase()}/${DEPOSIT_SELECTOR}`];
  if (rule.autopay) calls.push(`${rule.autopay.toLowerCase()}/${PAY_SELECTOR}`);
  return calls;
}

/**
 * The owner-signed pair that links the agent key with its rule, in one tx:
 * [MsgUpdateSpendingRules, MsgRegisterAuthenticator]. The agent may only call
 * vault.deposit() and autopay.pay(uint256), only move QOR, and only within the per-tx and daily caps.
 */
export async function linkAgentMsgs(rule: AgentRule): Promise<EncodeObject[]> {
  const owner = await ownerAccount();
  const proof = signAuthenticatorLinkEip191({
    chainId: CHAIN_ID,
    account: owner.cosmos,
    privateKey: agentPrivateKey(),
  });
  return linkAuthenticatorMsgs({
    owner: owner.cosmos,
    chainId: CHAIN_ID,
    ...proof,
    permissions: ["evm"],
    expiryUnix: rule.expiryUnix,
    label: AGENT_LABEL,
    spendingRule: {
      id: AGENT_LABEL,
      enabled: true,
      perTxLimit: rule.perTxLimit,
      dailyLimit: rule.dailyLimit,
      allowedDenoms: [DENOM],
      allowedEvmCalls: allowedCalls(rule),
    },
  });
}

/** The agent key's entry on the saver's account in any state: live, revoked or expired. */
export async function fetchAgentKey() {
  const owner = await ownerAccount();
  const agent = agentKey().address.toLowerCase().slice(2);
  const keys = await fetchAuthenticators({
    rest: REST,
    address: owner.cosmos,
  }).catch((err: unknown) => {
    // The chain answers 404 until the account's first authenticator exists.
    if (err instanceof Error && err.message.includes("not found")) return [];
    throw err;
  });
  return keys.find(
    (k) => k.pubkeyHex.toLowerCase().replace(/^0x/, "") === agent,
  );
}

/** The agent key's live link on the saver's account, if any (not revoked, not expired). */
export async function fetchAgentLink() {
  const key = await fetchAgentKey();
  return key && !key.revoked && Number(key.expiryUnix) > Date.now() / 1000
    ? key
    : undefined;
}

/** The spending rule the chain enforces on the agent: its own if it has one, else the account's. */
export async function fetchAgentRule() {
  const owner = await ownerAccount();
  const agent = agentKey().address.toLowerCase().slice(2);
  const rules = await fetchSpendingRules({
    rest: REST,
    address: owner.cosmos,
  }).catch((err: unknown) => {
    if (err instanceof Error && err.message.includes("not found"))
      return { rules: [], authenticatorRules: [] };
    throw err;
  });
  const own = rules.authenticatorRules.find(
    (r) => r.pubkeyHex.toLowerCase().replace(/^0x/, "") === agent,
  );
  return own?.rule ?? rules.rules.find((r) => r.id === AGENT_LABEL);
}

/** Owner-signed MsgRevokeAuthenticator: the agent key stops working at once. */
export async function revokeAgentMsg(): Promise<EncodeObject> {
  const owner = await ownerAccount();
  return revokeAuthenticatorMsg({
    owner: owner.cosmos,
    scheme: "secp256k1",
    pubkey: hexToBytes(agentKey().address),
  });
}

export interface AgentCall {
  to: Hex;
  data: Hex;
  valueWei: bigint;
  gasLimit?: number;
}

export interface AgentOutcome {
  ok: boolean;
  txHash?: string;
  height?: number;
  /** The chain's reason when it refused the call. */
  reason?: string;
  kind?: string;
}

// Agent signs with its own key; the SDK asks for an EIP-191 personal_sign of the auth digest.
function agentProvider(): Eip1193Provider {
  const agent = agentKey();
  return {
    async request({ method, params }) {
      if (method !== "personal_sign")
        throw new Error(`Unsupported method ${method}`);
      return agent.signMessage({ message: { raw: params[0] as Hex } });
    },
  };
}

/** The agent signs an EVM call for the saver's account; the relayer submits it and pays the fee. */
export async function agentExecute(call: AgentCall): Promise<AgentOutcome> {
  const owner = await ownerAccount();
  const agent = agentKey();
  const { address: relayerAddress, tx } = await relayer();
  const [{ nonce }, digestVersion] = await Promise.all([
    fetchAuthNonce({
      rest: REST,
      address: owner.cosmos,
      pubkey: agent.address,
    }),
    resolveEvmAuthDigestVersion({ rest: REST }),
  ]);
  const msg = await buildMetaMaskExecuteEvm({
    provider: agentProvider(),
    address: agent.address,
    relayer: relayerAddress,
    chainId: CHAIN_ID,
    account: owner.cosmos,
    to: call.to,
    value: call.valueWei.toString(),
    data: hexToBytes(call.data),
    gasLimit: call.gasLimit ?? 150_000,
    nonce,
    digestVersion,
  });
  // A fixed fee so a refused call still lands in a block as on-chain evidence.
  const gas = 900_000;
  const fee = {
    amount: [{ denom: DENOM, amount: String(gas * 0.15) }],
    gas: String(gas),
  };
  try {
    const res = await tx.signAndBroadcast([msg], fee);
    const [result] = decodeAuthenticatorExecutions(res, [msg]);
    return {
      ok: result?.success ?? false,
      txHash: res.transactionHash,
      height: res.height,
      reason: result?.success ? undefined : result?.reason || result?.vmError,
    };
  } catch (err) {
    if (err instanceof QoreTxError) {
      return {
        ok: false,
        txHash: err.txHash,
        kind: err.kind,
        reason: err.rawLog ?? err.message,
      };
    }
    throw err;
  }
}
