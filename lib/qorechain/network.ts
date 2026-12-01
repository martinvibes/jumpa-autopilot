import { createClient } from "@qorechain/sdk";
import { defineChain } from "viem";

export const CHAIN_ID = "qorechain-diana";
export const REST =
  process.env.QORE_REST_URL ?? "https://api-testnet.qore.host";
export const RPC = process.env.QORE_RPC_URL ?? "https://rpc-testnet.qore.host";
export const EVM_RPC =
  process.env.QORE_EVM_RPC_URL ?? "https://evm-testnet.qore.host";
export const DENOM = "uqor";

// Public explorer; the query string pins it to testnet for every visitor.
export const EXPLORER = "https://explore.qore.network";
export const explorerTx = (hash: string) =>
  `${EXPLORER}/tx/${hash}?network=testnet`;
export const explorerAddress = (address: string) =>
  `${EXPLORER}/address/${address}?network=testnet`;

// 1 QOR = 10^6 uqor on the native lane and 10^18 wei on the EVM lane.
export const WEI_PER_UQOR = 10n ** 12n;
export const UQOR_PER_QOR = 1_000_000n;

export const qoreTestnetEvm = defineChain({
  id: 9800,
  name: "QoreChain Testnet",
  nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 },
  rpcUrls: { default: { http: [EVM_RPC] } },
});

export function qoreClient() {
  return createClient({
    network: "testnet",
    endpoints: { rest: REST, rpc: RPC },
  });
}

export async function balanceUqor(address: string): Promise<bigint> {
  const res = await fetch(
    `${REST}/cosmos/bank/v1beta1/balances/${address}/by_denom?denom=${DENOM}`,
  );
  if (!res.ok) return 0n;
  const json = (await res.json()) as { balance?: { amount?: string } };
  return BigInt(json.balance?.amount ?? "0");
}

export function formatQor(uqor: bigint): string {
  const whole = uqor / UQOR_PER_QOR;
  const frac = (uqor % UQOR_PER_QOR)
    .toString()
    .padStart(6, "0")
    .replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole.toString();
}

export function parseQor(qor: string): bigint {
  const [whole, frac = ""] = qor.trim().split(".");
  if (!/^\d+$/.test(whole) || !/^\d{0,6}$/.test(frac)) {
    throw new Error(`"${qor}" is not a QOR amount`);
  }
  return BigInt(whole) * UQOR_PER_QOR + BigInt(frac.padEnd(6, "0"));
}
