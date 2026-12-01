import { explorerAddress, explorerTx } from "@/lib/qorechain/network";

export type ProofStatus = "allowed" | "refused" | "signed" | "contract";

export interface ProofItem {
  status: ProofStatus;
  title: string;
  /** The chain's reason, for a refused attempt. */
  detail?: string;
  id: string;
  href: string;
}

// Hashes and the vault address come from the testnet demo run (`npm run chain:demo`, 1 Dec 2026).
const LINK_TX =
  "EB114B484379BABAA0D0106FD15B23CD915F927234F26E11D66B59E094DAC4D1";
const ALLOWED_SAVE =
  "00DA940AD071FB09BFB26A5645AA584E2DB5BF9F25CF033C013F2BD71E7852DD";
const REFUSED_OVER_CAP =
  "7F60E9E77BBC1C3694B4DAF23E31728635F37252F515CC4AB533A57DFDA0A421";
const REFUSED_WITHDRAW =
  "A7C2A8F8AB4BE4E8210E8D74404A26C84D0C50DBFAC446D65CC0C32C4D58C432";
const VAULT = "0x5d89abd977788e25144b43e88c879581dd0c1e2a";

/** Server-only: the explorer helpers live beside the chain client. */
export const PROOF_ITEMS: ProofItem[] = [
  {
    status: "signed",
    title: "Rule signed and agent linked",
    detail: "Hybrid-signed mandate, hash in the memo",
    id: LINK_TX,
    href: explorerTx(LINK_TX),
  },
  {
    status: "allowed",
    title: "Agent saved 0.5 QOR",
    detail: "Within the 1 QOR per-save cap",
    id: ALLOWED_SAVE,
    href: explorerTx(ALLOWED_SAVE),
  },
  {
    status: "refused",
    title: "Agent tried to save 2 QOR",
    detail: "per-tx limit 1000000uqor exceeded (attempted 2000000)",
    id: REFUSED_OVER_CAP,
    href: explorerTx(REFUSED_OVER_CAP),
  },
  {
    status: "refused",
    title: "Agent tried vault.withdraw()",
    detail: "Call not in allowed_evm_calls: authenticator not permitted",
    id: REFUSED_WITHDRAW,
    href: explorerTx(REFUSED_WITHDRAW),
  },
  {
    status: "contract",
    title: "Savings vault",
    detail: "deposit() for the agent, withdraw() for you",
    id: VAULT,
    href: explorerAddress(VAULT),
  },
];
