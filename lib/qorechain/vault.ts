import { fetchEvmWindow, openEvmWindowMsg } from "@qorechain/sdk";
import {
  createPublicClient,
  createWalletClient,
  encodeFunctionData,
  type Hex,
  http,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import artifact from "@/contracts/jumpa-savings-vault.json";
import { ownerAccount } from "./keys";
import { qoreTestnetEvm, REST, WEI_PER_UQOR } from "./network";
import { ownerBroadcast } from "./owner";

export const vaultAbi = artifact.abi;

export const publicClient = createPublicClient({
  chain: qoreTestnetEvm,
  transport: http(),
});

export const depositCalldata = () =>
  encodeFunctionData({ abi: vaultAbi, functionName: "deposit" });
export const withdrawCalldata = (amountWei: bigint) =>
  encodeFunctionData({
    abi: vaultAbi,
    functionName: "withdraw",
    args: [amountWei],
  });

export async function totalSavedUqor(vault: Hex): Promise<bigint> {
  const wei = (await publicClient.readContract({
    address: vault,
    abi: vaultAbi,
    functionName: "totalSaved",
  })) as bigint;
  return wei / WEI_PER_UQOR;
}

/**
 * The saver's own EVM transactions need a scoped window: a hybrid-signed grant of
 * N blocks, M txs and a value cap (fees included), optionally narrowed to targets.
 */
export async function openScopedWindow(opts: {
  blocks: number;
  maxTxs: number;
  maxValueUqor: bigint;
  allowedTargets?: Hex[];
}) {
  const owner = await ownerAccount();
  const msg = openEvmWindowMsg({
    sender: owner.cosmos,
    blocks: opts.blocks,
    maxTxs: opts.maxTxs,
    maxValue: opts.maxValueUqor.toString(),
    ...(opts.allowedTargets ? { allowedTargets: opts.allowedTargets } : {}),
  });
  const res = await ownerBroadcast([msg]);
  return {
    txHash: res.transactionHash,
    window: await fetchEvmWindow({ rest: REST, address: owner.cosmos }),
  };
}

/** The saver's own EVM signer; every send still needs an open scoped window. */
export async function ownerWallet() {
  const owner = await ownerAccount();
  const account = privateKeyToAccount(owner.privateKey as Hex);
  return createWalletClient({
    account,
    chain: qoreTestnetEvm,
    transport: http(),
  });
}

/** Deploy the vault from the saver's EVM address, inside an unscoped one-tx window. */
export async function deployVault(): Promise<{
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
    abi: vaultAbi,
    bytecode: artifact.bytecode as Hex,
  });
  const receipt = await publicClient.waitForTransactionReceipt({
    hash: txHash,
  });
  if (!receipt.contractAddress || receipt.status !== "success") {
    throw new Error(`Vault deploy failed in ${txHash}`);
  }
  return { address: receipt.contractAddress, txHash, windowTx };
}

/** The saver tops up directly: a window scoped to the vault only, one tx, capped value. */
export async function ownerDeposit(vault: Hex, amountUqor: bigint) {
  const { txHash: windowTx } = await openScopedWindow({
    blocks: 60,
    maxTxs: 1,
    maxValueUqor: amountUqor + 500_000n,
    allowedTargets: [vault],
  });
  const wallet = await ownerWallet();
  const txHash = await wallet.sendTransaction({
    to: vault,
    data: depositCalldata(),
    value: amountUqor * WEI_PER_UQOR,
  });
  const receipt = await publicClient.waitForTransactionReceipt({
    hash: txHash,
  });
  return {
    txHash,
    windowTx,
    ok: receipt.status === "success",
    evmFeeUqor: evmFeeUqor(receipt),
  };
}

/** The saver takes savings back: withdraw() on a window scoped to the vault, one tx, fees only. */
export async function ownerWithdraw(vault: Hex, amountUqor: bigint) {
  const { txHash: windowTx } = await openScopedWindow({
    blocks: 60,
    maxTxs: 1,
    maxValueUqor: 500_000n,
    allowedTargets: [vault],
  });
  const wallet = await ownerWallet();
  const txHash = await wallet.sendTransaction({
    to: vault,
    data: withdrawCalldata(amountUqor * WEI_PER_UQOR),
  });
  const receipt = await publicClient.waitForTransactionReceipt({
    hash: txHash,
  });
  return {
    txHash,
    windowTx,
    ok: receipt.status === "success",
    evmFeeUqor: evmFeeUqor(receipt),
  };
}

/** What an EVM call actually cost, in uqor. */
export function evmFeeUqor(receipt: {
  gasUsed: bigint;
  effectiveGasPrice: bigint;
}) {
  return (receipt.gasUsed * receipt.effectiveGasPrice) / WEI_PER_UQOR;
}
