import { StargateClient } from "@cosmjs/stargate";
import {
  buildRegisterPqcKeyMsg,
  type EncodeObject,
  EthNativeSigner,
  fetchPqcStatus,
  signProofOfPossession,
} from "@qorechain/sdk";
import { hexToBytes } from "viem";
import { ownerAccount } from "./keys";
import { CHAIN_ID, DENOM, REST, RPC } from "./network";

async function accountSequence(address: string) {
  const res = await fetch(`${REST}/cosmos/auth/v1beta1/accounts/${address}`);
  if (!res.ok)
    throw new Error(`Account ${address} is not on chain yet; fund it first`);
  const json = (await res.json()) as {
    account: {
      account_number?: string;
      sequence?: string;
      base_account?: { account_number?: string; sequence?: string };
    };
  };
  const base = json.account.base_account ?? json.account;
  return {
    accountNumber: BigInt(base.account_number ?? "0"),
    sequence: BigInt(base.sequence ?? "0"),
  };
}

/** Sign with the saver's wallet (eth_secp256k1 + ML-DSA-87 hybrid) and broadcast. */
export async function ownerBroadcast(
  messages: EncodeObject[],
  opts: { classical?: boolean; gas?: number; memo?: string } = {},
) {
  const owner = await ownerAccount();
  const signer = new EthNativeSigner(owner, {
    rest: REST,
    signMode: opts.classical ? "classical" : "hybrid",
  });
  const gas = opts.gas ?? 800_000;
  // 0.15 uqor per gas, the SDK's default price above the 0.1 floor.
  const fee = {
    amount: [{ denom: DENOM, amount: String(Math.ceil(gas * 0.15)) }],
    gas: String(gas),
  };
  const transport = await StargateClient.connect(RPC);
  try {
    const result = await signer.signAndBroadcast(transport, {
      chainId: CHAIN_ID,
      ...(await accountSequence(owner.cosmos)),
      fee,
      messages,
      memo: opts.memo,
    });
    if (result.code !== 0) {
      throw new Error(
        `Tx ${result.transactionHash} failed (code ${result.code}): ${result.rawLog}`,
      );
    }
    return result;
  } finally {
    transport.disconnect();
  }
}

/** Register the saver's ML-DSA-87 key once; every later tx from this wallet is hybrid-signed. */
export async function ensureOwnerPqc(): Promise<string | undefined> {
  const owner = await ownerAccount();
  const status = await fetchPqcStatus({ rest: REST, address: owner.cosmos });
  if (status.registered) return undefined;
  const msg = buildRegisterPqcKeyMsg(owner.cosmos, {
    pqcKeypair: owner.pqc,
    ecdsaPubkey: hexToBytes(owner.publicKey as `0x${string}`),
    proofOfPossession: signProofOfPossession({
      chainId: CHAIN_ID,
      account: owner.cosmos,
      keypair: owner.pqc,
    }),
  });
  const result = await ownerBroadcast([msg], { classical: true, gas: 600_000 });
  return result.transactionHash;
}
