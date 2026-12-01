import {
  BaseError,
  ContractFunctionRevertedError,
  encodeFunctionData,
  type Hex,
  parseEventLogs,
  toFunctionSelector,
} from "viem";
import artifact from "@/contracts/jumpa-auto-pay.json";
import { WEI_PER_UQOR } from "./network";
import {
  evmFeeUqor,
  openScopedWindow,
  ownerWallet,
  publicClient,
} from "./vault";

// AutoPay: the saver's approved payees on chain. The agent may only call pay(id); the saver manages the list.

export const autopayAbi = artifact.abi;
export const PAY_SELECTOR = toFunctionSelector("pay(uint256)");

export const payCalldata = (payeeId: number) =>
  encodeFunctionData({
    abi: autopayAbi,
    functionName: "pay",
    args: [BigInt(payeeId)],
  });

export interface ChainPayee {
  id: number;
  wallet: Hex;
  maxUqor: bigint;
  active: boolean;
}

/** Every payee the contract holds, ids 1..payeeCount. */
export async function readChainPayees(contract: Hex): Promise<ChainPayee[]> {
  const count = (await publicClient.readContract({
    address: contract,
    abi: autopayAbi,
    functionName: "payeeCount",
  })) as bigint;
  const ids = Array.from({ length: Number(count) }, (_, i) => i + 1);
  return Promise.all(
    ids.map(async (id) => {
      const [wallet, maxWei, active] = (await publicClient.readContract({
        address: contract,
        abi: autopayAbi,
        functionName: "payees",
        args: [BigInt(id)],
      })) as [Hex, bigint, boolean];
      return { id, wallet, maxUqor: maxWei / WEI_PER_UQOR, active };
    }),
  );
}

/**
 * The chain reports a contract revert without its reason, so replay the call read-only from
 * the saver's address to name the AutoPay error, e.g. "OverPayeeLimit".
 */
export async function payRevertName(
  contract: Hex,
  from: Hex,
  payeeId: number,
  valueWei: bigint,
): Promise<string | null> {
  try {
    await publicClient.simulateContract({
      address: contract,
      abi: autopayAbi,
      functionName: "pay",
      args: [BigInt(payeeId)],
      value: valueWei,
      account: from,
    });
    return null;
  } catch (err) {
    const revert =
      err instanceof BaseError
        ? err.walk((e) => e instanceof ContractFunctionRevertedError)
        : null;
    return revert instanceof ContractFunctionRevertedError
      ? (revert.data?.errorName ?? null)
      : null;
  }
}

/** Deploy AutoPay from the saver's EVM address, inside an unscoped one-tx window. */
export async function deployAutoPay(): Promise<{
  address: Hex;
  txHash: Hex;
  windowTx: string;
}> {
  const { txHash: windowTx } = await openScopedWindow({
    blocks: 120,
    maxTxs: 1,
    maxValueUqor: 2_000_000n,
  });
  const wallet = await ownerWallet();
  const txHash = await wallet.deployContract({
    abi: autopayAbi,
    bytecode: artifact.bytecode as Hex,
  });
  const receipt = await publicClient.waitForTransactionReceipt({
    hash: txHash,
  });
  if (!receipt.contractAddress || receipt.status !== "success") {
    throw new Error(`AutoPay deploy failed in ${txHash}`);
  }
  return { address: receipt.contractAddress, txHash, windowTx };
}

/** One owner call on AutoPay: a window scoped to the contract, one tx, fees only. */
async function ownerCall(contract: Hex, data: Hex) {
  const { txHash: windowTx } = await openScopedWindow({
    blocks: 60,
    maxTxs: 1,
    maxValueUqor: 500_000n,
    allowedTargets: [contract],
  });
  const wallet = await ownerWallet();
  const txHash = await wallet.sendTransaction({ to: contract, data });
  const receipt = await publicClient.waitForTransactionReceipt({
    hash: txHash,
  });
  return {
    txHash,
    windowTx,
    ok: receipt.status === "success",
    evmFeeUqor: evmFeeUqor(receipt),
    receipt,
  };
}

/** The saver approves a payee; returns the id the contract gave it. */
export async function ownerAddPayee(
  contract: Hex,
  wallet: Hex,
  maxUqor: bigint,
) {
  const { receipt, ...res } = await ownerCall(
    contract,
    encodeFunctionData({
      abi: autopayAbi,
      functionName: "addPayee",
      args: [wallet, maxUqor * WEI_PER_UQOR],
    }),
  );
  const [added] = parseEventLogs({
    abi: autopayAbi,
    logs: receipt.logs,
    eventName: "PayeeAdded",
  }) as unknown as { args: { id: bigint } }[];
  if (!res.ok || !added)
    throw new Error(`Adding the payee failed in ${res.txHash}`);
  return { ...res, id: Number(added.args.id) };
}

/** The saver changes a payee's max or turns it off. */
export async function ownerSetPayee(
  contract: Hex,
  id: number,
  maxUqor: bigint,
  active: boolean,
) {
  const { receipt: _, ...res } = await ownerCall(
    contract,
    encodeFunctionData({
      abi: autopayAbi,
      functionName: "setPayee",
      args: [BigInt(id), maxUqor * WEI_PER_UQOR, active],
    }),
  );
  if (!res.ok) throw new Error(`Updating the payee failed in ${res.txHash}`);
  return res;
}
