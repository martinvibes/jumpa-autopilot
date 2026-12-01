/** Copy and structured content for the public landing page (`app/page.tsx`). */

const IMG = "/images/landing";

export const REPO_URL = "https://github.com/martinvibes/jumpa-autopilot";

export const NAV_LINKS = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "Features", href: "/#features" },
  { label: "Security", href: "/#security" },
  { label: "Proof", href: "/#proof" },
  { label: "FAQ", href: "/#faq" },
] as const;

export const CTA = {
  open: { label: "Open the app", href: "/home" },
  github: { label: "View on GitHub", href: REPO_URL },
} as const;

export const HERO = {
  badge: { lead: "Live on ", strong: "QoreChain", tail: " testnet" },
  heading: { lead: "Money on autopilot. Limits on ", accent: "chain." },
  subhead:
    "Tell Jumpa what to save and who to pay, by text or voice. You sign the limits once with a post-quantum key, and QoreChain checks every move the agent makes against them. If the agent gets it wrong, the chain says no.",
  stack: ["ML-DSA-87", "Spending rules", "Authenticator lane"],
  builtOn: {
    label: "Built on",
    name: "QoreChain",
    href: "https://qorechain.io",
  },
} as const;

export interface Step {
  title: string;
  body: string;
  /** A real screen from the app at 393×852, exported at 2x. */
  image: { src: string; alt: string };
}

export const HOW_IT_WORKS = {
  badge: "How it works",
  heading: "Say it once. The chain does the rest.",
  subhead: "Three steps from one sentence to money that moves itself.",
  steps: [
    {
      title: "Tell it",
      body: "Type or say what you want: “Save 0.5 QOR a day, never more than 1.” Or “Pay my internet bill every month.” Autopilot turns it into a rule you can read before anything happens.",
      image: {
        src: `${IMG}/shot-rule.webp`,
        alt: "Autopilot drafting a savings rule from a chat message",
      },
    },
    {
      title: "Sign the rule",
      body: "One tap signs the rule with your post-quantum key. The limits and the agent's key are written to your account on QoreChain, with an expiry.",
      image: {
        src: `${IMG}/shot-linked.webp`,
        alt: "The signed rule, marked as enforced on chain",
      },
    },
    {
      title: "It acts. The chain enforces.",
      body: "The agent saves and pays on its own. Ask it for more than your cap, or for a contract call your rule doesn't name, and the chain refuses the transaction.",
      image: {
        src: `${IMG}/shot-refused.webp`,
        alt: "An allowed save, then a save the chain refused for going over the cap",
      },
    },
  ] satisfies Step[],
} as const;

export type FeatureId =
  | "chat"
  | "autopay"
  | "triggers"
  | "scheduled"
  | "limits"
  | "quantum"
  | "notify"
  | "revoke"
  | "receipts";

export interface Feature {
  id: FeatureId;
  pill: string;
  title: string;
  body: string;
}

export const FEATURES = {
  badge: "Features",
  heading: "Everything a money agent needs. Nothing it shouldn't have.",
  cards: [
    {
      id: "chat",
      pill: "Chat",
      title: "Say it. It's drafted.",
      body: "Type it, say it, or attach a payslip or a bill. Autopilot drafts the rule, payee or plan in plain words and waits for your signature.",
    },
    {
      id: "autopay",
      pill: "AutoPay",
      title: "Bills and people, paid.",
      body: "Approve a payee once, with a limit. The agent pays them on time, and AutoPay refuses anyone you never approved.",
    },
    {
      id: "triggers",
      pill: "Smart triggers",
      title: "Rules that react.",
      body: "Save a share of every payday, save whatever sits above a balance you pick, and pause your plans if your wallet runs low.",
    },
    {
      id: "scheduled",
      pill: "Plans",
      title: "Set it once.",
      body: "“Save 0.5 QOR every day.” “Pay rent on the 1st.” The agent runs on its own, and the chain stops it at your daily cap.",
    },
    {
      id: "limits",
      pill: "On-chain limits",
      title: "Four limits, checked every time.",
      body: "A cap per move, a cap per day, the calls it may make and an expiry. QoreChain checks all four on every transaction.",
    },
    {
      id: "quantum",
      pill: "Post-quantum",
      title: "Signed for after Q-Day.",
      body: "Your rule carries an ML-DSA-87 signature alongside secp256k1, verified against the key registered on your account.",
    },
    {
      id: "notify",
      pill: "Notifications",
      title: "Nothing moves quietly.",
      body: "Every save, payment and refusal lands in your notifications, with a live bell the moment it happens.",
    },
    {
      id: "revoke",
      pill: "Kill switch",
      title: "Revoke in one tap.",
      body: "Changed your mind? Revoke the agent's key and it cannot move anything again. Its key expires on its own anyway.",
    },
    {
      id: "receipts",
      pill: "Receipts",
      title: "Proof, not promises.",
      body: "Every save, payment and refusal links to its transaction on the QoreChain explorer.",
    },
  ] satisfies Feature[],
} as const;

export type SecurityId = "quantum" | "keys" | "refusals";

export const SECURITY = {
  badge: "Security",
  heading: "The AI proposes. The chain decides.",
  subhead:
    "Autopilot can understand what you want. It never decides how much of your money it may move, or where it goes. Your signed rule does.",
  cards: [
    {
      id: "quantum",
      title: "Hybrid signatures",
      body: "Your mandate is signed with secp256k1 and ML-DSA-87 together, and checked against your on-chain post-quantum key before the agent is linked.",
    },
    {
      id: "keys",
      title: "An agent key with no money",
      body: "The agent only signs requests. A separate relayer submits them and pays the fee. Your balance moves only if your rule allows it.",
    },
    {
      id: "refusals",
      title: "Refused on chain, not in code",
      body: "Over a cap, past the expiry, or a contract call your rule doesn't name: the transaction lands, is refused, and nothing moves.",
    },
  ] satisfies { id: SecurityId; title: string; body: string }[],
  /** The chain's own words on the over-cap attempt in the demo run. */
  refusal: {
    label: "Refused by chain",
    request: "Save 2 QOR",
    reason: "per-tx limit 1000000uqor exceeded (attempted 2000000)",
  },
} as const;

export const PROOF = {
  badge: "Proof",
  heading: "Don't take our word for it.",
  subhead:
    "Real transactions from the Autopilot demo on QoreChain testnet. Open any of them on the explorer.",
} as const;

export const ROADMAP = {
  badge: "Coming soon",
  heading: "Where Autopilot goes next.",
  items: [
    {
      title: "Supplier payments for merchants",
      body: "Merchants approve suppliers once, and Autopilot settles invoices within signed limits.",
    },
    {
      title: "Naira and USDC in Jumpa",
      body: "The same signed limits, on the money Jumpa users already keep.",
    },
    {
      title: "Mainnet",
      body: "Autopilot follows QoreChain's authenticator lanes from testnet to mainnet.",
    },
  ],
  tag: "Coming soon",
} as const;

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ = {
  badge: "FAQ",
  heading: "Frequently asked questions",
  subhead: "Quick answers about Autopilot, the agent and the chain.",
  support: {
    label: "Have another question?",
    cta: "Ask on GitHub",
    href: `${REPO_URL}/issues`,
  },
  items: [
    {
      question: "What is Jumpa Autopilot?",
      answer:
        "A money agent you talk to. You tell it what to save and who to pay, sign the limits once, and it does the rest. QoreChain enforces those limits on every transaction the agent makes.",
    },
    {
      question: "Can the agent take my money?",
      answer:
        "Not beyond what you signed. Every move is capped per move and per day, and stops when the key expires. The only contract calls it may make are deposit() on your vault and pay() on your AutoPay contract, and pay() reaches only payees you approved, each with its own limit. Withdrawing and approving payees are yours alone. A plain QOR send is held by the same caps, so even a stolen agent key could move no more than your daily cap before you revoke it.",
    },
    {
      question: "What if the AI gets it wrong or is tricked?",
      answer:
        "The model never decides what is allowed. If it asks for too much, or for the wrong call, the chain refuses the transaction and the agent tells you what the chain said.",
    },
    {
      question: "What does post-quantum mean here?",
      answer:
        "Your rule is signed with ML-DSA-87, the NIST post-quantum signature scheme, alongside a classic secp256k1 signature. Both keys are registered on your QoreChain account.",
    },
    {
      question: "How do I stop it?",
      answer:
        "Revoke the agent's key in one tap and it can no longer act. Every key also carries an expiry, so the agent stops on its own when the rule ends.",
    },
    {
      question: "What are smart triggers?",
      answer:
        "Rules that react to your wallet instead of a clock. Payday sweep saves a share of each transfer in, Keep a floor saves whatever sits above a balance you pick, and Safety stop pauses your plans if your wallet drops below a line. You sign each one, and every save still runs inside your rule on chain.",
    },
    {
      question: "Who pays the transaction fees?",
      answer:
        "A relayer account submits the agent's requests and pays the fees. The agent's key never holds funds.",
    },
    {
      question: "Is this real money?",
      answer:
        "Not yet. Autopilot runs on QoreChain testnet, where QOR has no value. Mainnet is on the roadmap.",
    },
    {
      question: "How does it relate to Jumpa?",
      answer:
        "Jumpa is a live, chat-first wallet at usejumpa.com. Autopilot is its money agent, built on Jumpa's interface for the QoreChain Developer Fest.",
    },
    {
      question: "Can I run it myself?",
      answer:
        "Yes. The code is open source under MIT. Clone the repository, follow the README, and the setup script prepares your testnet accounts.",
    },
  ] satisfies FaqItem[],
} as const;

export const CLOSING = {
  heading: {
    lead: "Money that moves itself, within limits you ",
    accent: "sign.",
  },
  subhead:
    "Open the app, tell the agent what to save and who to pay, and watch the chain hold it to your word.",
  bubbles: {
    ask: "Save 0.5 QOR every day",
    refused: "Refused by chain: over your per-save cap",
  },
  /** QoreChain features the app uses, scrolled in the closing band. */
  marquee: [
    "ML-DSA-87 signatures",
    "Spending rules",
    "Authenticator lanes",
    "Per-save limits",
    "Daily limits",
    "Allowed EVM calls",
    "Approved payees",
    "Key expiry",
    "Scoped EVM windows",
    "Hybrid signing",
  ],
} as const;

export const FOOTER = {
  tagline: "Money on autopilot. Limits on chain.",
  built: "Built for the QoreChain Developer Fest",
  copyright:
    "MIT licensed. Interface from Jumpa, © 2026 Jumpa Technologies Limited.",
} as const;

export const FOOTER_COLUMNS = [
  { heading: "Links", links: NAV_LINKS },
  {
    heading: "Project",
    links: [
      { label: "Open the app", href: "/home" },
      { label: "GitHub", href: REPO_URL },
    ],
  },
  {
    heading: "Built on",
    links: [
      { label: "Jumpa", href: "https://usejumpa.com" },
      { label: "QoreChain", href: "https://qorechain.io" },
      { label: "QoreChain docs", href: "https://docs.qorechain.io" },
    ],
  },
] as const;
