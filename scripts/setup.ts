import { deployAutoPay } from "@/lib/qorechain/autopay";
import { ownerAccount, relayerAccount } from "@/lib/qorechain/keys";
import {
  balanceUqor,
  DENOM,
  formatQor,
  parseQor,
} from "@/lib/qorechain/network";
import { ensureOwnerPqc } from "@/lib/qorechain/owner";
import { relayer } from "@/lib/qorechain/relayer";
import { deployVault } from "@/lib/qorechain/vault";
import { readState, writeState } from "@/lib/state";

// Idempotent testnet setup: each step checks the chain first and skips work already done.
const SAVER_FLOAT = parseQor("30");

const step = (label: string, detail = "") =>
  console.log(`- ${label}${detail ? `: ${detail}` : ""}`);

const state = await readState();
const owner = await ownerAccount();
const relayerAddress = (await relayerAccount()).account.address;

const relayerBalance = await balanceUqor(relayerAddress);
if (relayerBalance === 0n) {
  console.log(
    `Relayer ${relayerAddress} has no QOR. Claim the faucet to it, then run this again.`,
  );
  process.exit(1);
}
step("relayer balance", `${formatQor(relayerBalance)} QOR`);

const { tx } = await relayer();
step("relayer ML-DSA-87 key", "registered, signing hybrid");

if ((await balanceUqor(owner.cosmos)) < SAVER_FLOAT / 2n) {
  const res = await tx.bankSend(owner.cosmos, [
    { denom: DENOM, amount: SAVER_FLOAT.toString() },
  ]);
  state.setupTxs.fundSaver = res.transactionHash;
  step(
    "funded saver",
    `${formatQor(SAVER_FLOAT)} QOR in ${res.transactionHash}`,
  );
}
step("saver balance", `${formatQor(await balanceUqor(owner.cosmos))} QOR`);

const pqcTx = await ensureOwnerPqc();
if (pqcTx) state.setupTxs.saverPqc = pqcTx;
step(
  "saver ML-DSA-87 key",
  pqcTx ? `registered in ${pqcTx}` : "already registered",
);

if (!state.vault) {
  const vault = await deployVault();
  state.vault = vault.address;
  state.setupTxs.deployWindow = vault.windowTx;
  state.setupTxs.deployVault = vault.txHash;
  step(
    "vault deployed",
    `${vault.address} (window ${vault.windowTx}, deploy ${vault.txHash})`,
  );
} else {
  step("vault", state.vault);
}

if (!state.autopay) {
  const autopay = await deployAutoPay();
  state.autopay = autopay.address;
  state.setupTxs.deployAutoPayWindow = autopay.windowTx;
  state.setupTxs.deployAutoPay = autopay.txHash;
  step(
    "AutoPay deployed",
    `${autopay.address} (window ${autopay.windowTx}, deploy ${autopay.txHash})`,
  );
} else {
  step("AutoPay", state.autopay);
}

await writeState(state);
tx.disconnect();
console.log("\nSetup complete. Open the app or run npm run chain:demo.");
