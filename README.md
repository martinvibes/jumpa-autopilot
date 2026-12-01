# Jumpa Autopilot

**A chat-first savings agent whose spending limits are enforced by QoreChain, not by the AI.**

You tell the agent what to save in plain words. It drafts a rule, you sign that rule with a
post-quantum key, and the chain stores it. From then on the agent can move money into your
savings vault and nothing else: never more than the per-save cap, never more than the daily cap,
never after the key expires, and never to any contract function other than `deposit()`. If the
model is wrong, confused or prompt-injected, the chain refuses the transaction.

Built for the QoreChain Developer Fest, **Post-Quantum AI Agents** track.

## Why it exists

[Jumpa](https://usejumpa.com) is a live, mobile-first wallet where people send, swap, save and
spend from one conversation ("Chat, Don't Tap"). The obvious next step is an agent that acts for
the user without asking every time. The hard part is trust: an LLM should never be the thing that
decides how much of someone's money it may move.

Autopilot puts that decision on chain:

- the **user** decides the limits and signs them, with a key that stays safe after Q-Day;
- the **chain** enforces them on every transaction;
- the **agent** only proposes and executes, and reports what the chain said.

## How QoreChain enforces it

| Requirement | What Autopilot uses | Where |
| --- | --- | --- |
| Smart-account spending rules | `MsgUpdateSpendingRules` + `MsgRegisterAuthenticator`, sent as one owner-signed tx | [`lib/qorechain/agent.ts`](lib/qorechain/agent.ts) |
| Value limits | `perTxLimit` (per save) and `dailyLimit` (per UTC day), in uqor | same |
| Target limits | `allowedEvmCalls: ["<vault>/0xd0e30db0"]`, so the agent may only call `deposit()` | same |
| Duration limits | the agent key's `expiryUnix` | same |
| Transaction limits | each agent execution carries a per-key nonce the chain checks and consumes, so a signed request runs once; the saver's EVM window caps its own transaction count (`maxTxs`) | same, and [`lib/qorechain/vault.ts`](lib/qorechain/vault.ts) |
| Authenticated messaging | the saver's mandate is signed with secp256k1 **and** ML-DSA-87 (QoreSign `signMessage`); the agent verifies it against the key registered on chain (`verifyMessageWithChain`) before it links or acts | [`lib/mandate.ts`](lib/mandate.ts) |
| Scoped EVM window | the saver's own EVM transactions run inside `MsgOpenEVMWindow` grants: one for the vault deploy, one narrowed to the vault address for top-ups | [`lib/qorechain/vault.ts`](lib/qorechain/vault.ts) |
| Post-quantum signatures | saver and relayer register ML-DSA-87 keys; every later tx they send is hybrid-signed | [`lib/qorechain/owner.ts`](lib/qorechain/owner.ts), [`lib/qorechain/relayer.ts`](lib/qorechain/relayer.ts) |

## The flow

```mermaid
sequenceDiagram
    actor Saver
    participant Chat as Autopilot chat
    participant Agent as Agent (DeepSeek + tools)
    participant Wallet as Saver wallet
    participant Relayer
    participant Chain as QoreChain

    Saver->>Chat: "Save 0.5 QOR at a time, max 1 per save, for a week"
    Chat->>Agent: propose_rule
    Agent-->>Chat: rule card (caps, target, expiry)
    Saver->>Wallet: Sign & link
    Wallet->>Wallet: sign mandate (secp256k1 + ML-DSA-87)
    Wallet->>Chain: verify signature against registered ML-DSA-87 key
    Wallet->>Chain: [UpdateSpendingRules, RegisterAuthenticator] + mandate hash in memo
    Saver->>Chat: "Save 0.5 QOR now"
    Agent->>Agent: sign auth digest with agent key
    Agent->>Relayer: MsgExecuteEVM (deposit, 0.5 QOR)
    Relayer->>Chain: broadcast, hybrid-signed, pays the fee
    Chain-->>Chat: allowed, tx hash
    Saver->>Chat: "Save 2 QOR now"
    Relayer->>Chain: MsgExecuteEVM (deposit, 2 QOR)
    Chain-->>Chat: refused, over the per-save limit
```

The agent key never holds funds. It signs a domain-separated digest; a separate relayer account
submits it and pays the fee; the chain spends from the saver's account only if the rule allows it.

## Try it

Requirements: Node 22+, a DeepSeek API key, and testnet QOR from the QoreChain Dashboard faucet.

```bash
npm install
npm run chain:keys      # creates saver, relayer and agent keys in .env.local and prints addresses
# claim faucet QOR to the relayer address it prints, add DEEPSEEK_API to .env.local
npm run chain:setup     # registers PQC keys, funds the saver, deploys the vault (idempotent)
npm run chain:demo      # scoped top-up, signed mandate, one allowed save, two refused attempts
npm run dev             # the chat at http://localhost:3000
```

`npm run chain:compile` rebuilds the vault artifact from [`contracts/JumpaSavingsVault.sol`](contracts/JumpaSavingsVault.sol).

## Project structure

```
app/                     routes only: the chat page and two API routes
  api/chat/route.ts      one saver message in, agent reply and cards out
  api/rule/route.ts      "Sign & link": mandate signature, verification, on-chain link
components/
  chat/                  chat primitives ported from Jumpa (bubble, composer, dock, cards)
  autopilot/             rule, action and savings cards, and the chat screen
contracts/               JumpaSavingsVault.sol and its compiled artifact
lib/
  qorechain/             network, keys, hybrid signers, relayer, agent lane, vault
  autopilot.ts           approve a rule, save, attempt a withdraw, read savings
  mandate.ts             mandate text, hybrid signing and on-chain verification
  llm.ts                 DeepSeek tool loop; the model never decides what is allowed
  state.ts               local record of the vault, the mandate and agent activity
scripts/                 key generation, testnet setup, end-to-end demo
```

## Honest limitations

- **Testnet only.** QoreChain's authenticator lanes are enabled on testnet; mainnet support is up to the network.
- **Demo wallet keys live in `.env.local` on the server.** In Jumpa, keys are generated and kept on the user's device; this repo keeps them server-side so judges can run it in one command.
- **Target limits apply to contract calls.** `allowedEvmCalls` bounds calls with calldata. A plain value transfer is still bounded by the per-save and daily caps.
- **The daily cap resets per UTC day**, as the chain defines it.

## Credits

- UI components, design tokens and chat layout are ported from
  [Jumpa](https://github.com/official-jumpa/jumpa-web-app) (MIT, © 2026 Jumpa Technologies Limited).
  Everything QoreChain-related in this repository was written during the fest.
- [`@qorechain/sdk`](https://www.npmjs.com/package/@qorechain/sdk) and
  [`@qorechain/qoresign`](https://www.npmjs.com/package/@qorechain/qoresign): accounts, PQC
  registration, authenticators, spending rules, EVM windows, hybrid message signing.
- [viem](https://viem.sh) for the EVM lane, [CosmJS](https://github.com/cosmos/cosmjs) for broadcasting.
- [DeepSeek](https://deepseek.com) for the chat model.
- [Geist](https://vercel.com/font) typeface (SIL Open Font License).

## License

[MIT](LICENSE)
