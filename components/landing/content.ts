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
  heading: { lead: "Savings on autopilot. Limits on ", accent: "chain." },
  subhead:
    "Tell Jumpa what to save, by text or voice. You sign the limits once with a post-quantum key, and QoreChain checks every move the agent makes against them. If the agent gets it wrong, the chain says no.",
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
  subhead: "Three steps from one sentence to savings that run themselves.",
  steps: [
    {
      title: "Tell it",
      body: "Type or say what you want: “Save 0.5 QOR at a time, never more than 1, for a week.” Autopilot turns it into a rule you can read before anything happens.",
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
      title: "It saves. The chain enforces.",
      body: "The agent saves into your vault on its own. Ask it for more than your cap, or for anything but a deposit, and the chain refuses the transaction.",
      image: {
        src: `${IMG}/shot-refused.webp`,
        alt: "An allowed save, then a save the chain refused for going over the cap",
      },
    },
  ] satisfies Step[],
} as const;

export type FeatureId =
  | "chat"
  | "scheduled"
  | "limits"
  | "quantum"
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
  heading: "Everything a savings agent needs. Nothing it shouldn't have.",
  cards: [
    {
      id: "chat",
      pill: "Chat",
      title: "Save by saying so.",
      body: "Type it, say it, or attach a payslip or a bill. Autopilot drafts a rule in plain words and waits for your signature.",
    },
    {
      id: "scheduled",
      pill: "Scheduled saves",
      title: "Set it once.",
      body: "“Save 0.5 QOR every day.” The agent runs on its own, and the chain stops it at your daily cap.",
    },
    {
      id: "limits",
      pill: "On-chain limits",
      title: "Four limits, checked every time.",
      body: "A cap per save, a cap per day, one allowed call and an expiry. QoreChain checks all four on every transaction.",
    },
    {
      id: "quantum",
      pill: "Post-quantum",
      title: "Signed for after Q-Day.",
      body: "Your rule carries an ML-DSA-87 signature alongside secp256k1, verified against the key registered on your account.",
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
      body: "Every save, and every refusal, links to its transaction on the QoreChain explorer.",
    },
  ] satisfies Feature[],
} as const;

export type SecurityId = "quantum" | "keys" | "refusals";

export const SECURITY = {
  badge: "Security",
  heading: "The AI proposes. The chain decides.",
  subhead:
    "Autopilot can understand what you want. It never decides how much of your money it may move. Your signed rule does.",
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
      body: "Over a cap, past the expiry, or any call but deposit(): the transaction lands, is refused, and nothing moves.",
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
      title: "Naira and USDC savings in Jumpa",
      body: "The same signed limits, on the savings Jumpa users already keep.",
    },
    {
      title: "One agent across chains",
      body: "One mandate, enforced wherever your money sits.",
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
        "A savings agent you talk to. You tell it what to save, sign the limits once, and it saves for you. QoreChain enforces those limits on every transaction the agent makes.",
    },
    {
      question: "Can the agent take my money?",
      answer:
        "No. Its key may only call deposit() on your own savings vault, within your caps and before its expiry. Withdrawing is reserved for you, and the chain refuses anything else.",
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
        "Jumpa is a live, chat-first wallet at usejumpa.com. Autopilot is its savings agent, built on Jumpa's interface for the QoreChain Developer Fest.",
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
    lead: "Savings that run themselves, within limits you ",
    accent: "sign.",
  },
  subhead:
    "Open the app, tell the agent what to save, and watch the chain hold it to your word.",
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
    "Key expiry",
    "Scoped EVM windows",
    "Hybrid signing",
  ],
} as const;

export const FOOTER = {
  tagline: "Savings on autopilot. Limits on chain.",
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
