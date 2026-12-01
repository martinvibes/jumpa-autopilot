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

// Testnet runs on 1 Dec 2026: `npm run chain:demo`, the scheduler, the revoke switch, AutoPay and triggers.
const LINK_TX =
  "EB114B484379BABAA0D0106FD15B23CD915F927234F26E11D66B59E094DAC4D1";
const ALLOWED_SAVE =
  "00DA940AD071FB09BFB26A5645AA584E2DB5BF9F25CF033C013F2BD71E7852DD";
const REFUSED_OVER_CAP =
  "7F60E9E77BBC1C3694B4DAF23E31728635F37252F515CC4AB533A57DFDA0A421";
const REFUSED_WITHDRAW =
  "A7C2A8F8AB4BE4E8210E8D74404A26C84D0C50DBFAC446D65CC0C32C4D58C432";
const SCHEDULED_SAVE =
  "B95D26225DE8511108D6BE245B1D750EA0BA31A1697A522206981B3864F77506";
const SCHEDULED_OVER_DAILY =
  "8F5FB4499A66BF6EAB1101601149C87A263A3237B2E5D37E86DB5770FBD20DD1";
const REFUSED_REVOKED =
  "6913B66B684F3875804E4C02886E170858BD5383B58C23BBE930B4AFAE22E1F3";
const ALLOWED_PAY =
  "FCA028810850AB77106AE3483F8CC31A2A357D084FE35F8E2E62B070EA9EAE54";
const REFUSED_UNKNOWN_PAYEE =
  "E08172330A7ED6DDDC4F3291D2729FA360C18A0AD08727C9AE0213DF7202F6F5";
const PAYDAY_SWEEP =
  "8A626884D6DFCEEBB821C924EFEFC76E23C029ED6C07AD3ABFE743F23362372D";
const VAULT = "0x5d89abd977788e25144b43e88c879581dd0c1e2a";
const AUTOPAY = "0x6d2a198fc8dcca3eeee0fc85e8a0d3b8f29aefc8";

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
    status: "allowed",
    title: "Agent paid the electricity bill, 1 QOR",
    detail: "pay() on AutoPay, to a payee you approved",
    id: ALLOWED_PAY,
    href: explorerTx(ALLOWED_PAY),
  },
  {
    status: "refused",
    title: "Agent tried to pay someone you never approved",
    detail: "AutoPay reverted: UnknownPayee",
    id: REFUSED_UNKNOWN_PAYEE,
    href: explorerTx(REFUSED_UNKNOWN_PAYEE),
  },
  {
    status: "allowed",
    title: "Scheduled save ran on its own",
    detail: "0.5 QOR from a signed schedule, no chat needed",
    id: SCHEDULED_SAVE,
    href: explorerTx(SCHEDULED_SAVE),
  },
  {
    status: "refused",
    title: "Scheduled save past the daily cap",
    detail: "daily limit 3000000uqor exceeded: spent 3000000, remaining 0",
    id: SCHEDULED_OVER_DAILY,
    href: explorerTx(SCHEDULED_OVER_DAILY),
  },
  {
    status: "allowed",
    title: "Payday sweep saved 0.2 QOR",
    detail: "20% of a 1 QOR transfer in, from a signed trigger",
    id: PAYDAY_SWEEP,
    href: explorerTx(PAYDAY_SWEEP),
  },
  {
    status: "refused",
    title: "Agent tried to save after you revoked it",
    detail: "linked key is unbound or revoked",
    id: REFUSED_REVOKED,
    href: explorerTx(REFUSED_REVOKED),
  },
  {
    status: "contract",
    title: "Savings vault",
    detail: "deposit() for the agent, withdraw() for you",
    id: VAULT,
    href: explorerAddress(VAULT),
  },
  {
    status: "contract",
    title: "AutoPay",
    detail: "pay() for the agent, payees and limits set by you",
    id: AUTOPAY,
    href: explorerAddress(AUTOPAY),
  },
];
