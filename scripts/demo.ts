import {
  approveRule,
  attemptWithdraw,
  saveNow,
  savingsSnapshot,
} from "@/lib/autopilot";
import type { ActionResult } from "@/lib/chat";
import { parseQor } from "@/lib/qorechain/network";
import { relayer } from "@/lib/qorechain/relayer";
import { ownerDeposit } from "@/lib/qorechain/vault";
import { readState } from "@/lib/state";

// The whole story from the terminal: sign a rule, one save inside it, two the chain refuses.
const state = await readState();
if (!state.vault) {
  console.log("No vault yet. Run npm run chain:setup first.");
  process.exit(1);
}

function report(label: string, r: ActionResult) {
  console.log(`${(r.ok ? "ALLOWED" : "REFUSED").padEnd(8)} ${label}`);
  if (r.txHash) console.log(`         tx ${r.txHash}`);
  if (r.reason) console.log(`         chain: ${r.reason}`);
}

const top = await ownerDeposit(state.vault, parseQor("1"));
console.log(`SAVER    tops up 1 QOR through a window scoped to the vault only`);
console.log(`         window ${top.windowTx}\n         tx ${top.txHash}`);

const rule = await approveRule({
  saveQor: "0.5",
  perSaveCapQor: "1",
  dailyCapQor: "3",
  days: 7,
});
console.log(
  "SIGNED   mandate (secp256k1 + ML-DSA-87), verified against the on-chain key",
);
console.log(
  `         link tx ${rule.linkTx}\n         mandate ${rule.mandateHash}`,
);

report("agent saves 0.5 QOR", await saveNow("0.5"));
report("agent tries to save 2 QOR (cap is 1 QOR per save)", await saveNow("2"));
report(
  "agent tries vault.withdraw() (only deposit() is allowed)",
  await attemptWithdraw("0.5"),
);

const snap = await savingsSnapshot();
console.log(
  `\nVault ${snap.vault} holds ${snap.savedQor} QOR; wallet holds ${snap.walletQor} QOR`,
);
(await relayer()).tx.disconnect();
