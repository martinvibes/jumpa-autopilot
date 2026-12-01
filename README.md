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

## Live on testnet

Every address and transaction below is on `qorechain-diana` and opens in the
[QoreChain explorer](https://explore.qore.network/?network=testnet).

| Role | Address |
| --- | --- |
| Saver (owner of the rule) | [`qor1e6rjusv7vjjedhp032ys2yujz5d855m505hjuj`](https://explore.qore.network/address/qor1e6rjusv7vjjedhp032ys2yujz5d855m505hjuj?network=testnet) (EVM `0xcE872e419E64a596dC2F8a89051392151a7A5374`) |
| Relayer (pays fees, hybrid-signed) | [`qor17ms2zu6fysv2d23wgwz8hmhttzdrlw6u89uqye`](https://explore.qore.network/address/qor17ms2zu6fysv2d23wgwz8hmhttzdrlw6u89uqye?network=testnet) |
| Agent key (linked authenticator, holds nothing) | `0x2276f289f93F9b9a5ce960E5769aA363d8C14aE0` |
| Savings vault (`JumpaSavingsVault`) | [`0x5d89abd977788e25144b43e88c879581dd0c1e2a`](https://explore.qore.network/address/0x5d89abd977788e25144b43e88c879581dd0c1e2a?network=testnet) |

| Step | Result | Transaction |
| --- | --- | --- |
| Relayer funds the saver (hybrid-signed) | ok | [`E668B034…2A8CBF6C`](https://explore.qore.network/tx/E668B034D00AFB5813C7C1C5B8C6F8444660FA4A74A1E0168C8E5DD52A8CBF6C?network=testnet) |
| Saver registers its ML-DSA-87 key | ok | [`E0B6ABFF…DDA91952`](https://explore.qore.network/tx/E0B6ABFF5BAB8C4DDA5985B785F4112BF3B2892D72AD155C8C6BA4ECDDA91952?network=testnet) |
| Vault deploy inside a one-tx EVM window | ok | window [`C4C9B0B9…D90C373C`](https://explore.qore.network/tx/C4C9B0B9FED0E4AF80E2B7E34AC990208A63F47596CAAC9C87F2756DD90C373C?network=testnet), deploy [`0x4561093b…32187973`](https://explore.qore.network/tx/0x4561093b5028e4ad591c11ce2d112b754ab812aeb48ea26e36c4aafb32187973?network=testnet) |
| Saver top-up through a window scoped to the vault | ok | window [`AD44985D…6A50C0C7`](https://explore.qore.network/tx/AD44985D4FB19305CC943F90EBC5A1403736B8751ADCED7E6666A6CD6A50C0C7?network=testnet), deposit [`0xa82be705…689979e8`](https://explore.qore.network/tx/0xa82be70558cae58b0586b2c1c8906c96d430927dfca6f689e2418c3c689979e8?network=testnet) |
| Signed mandate + agent linked with spending rule | ok | [`EB114B48…94DAC4D1`](https://explore.qore.network/tx/EB114B484379BABAA0D0106FD15B23CD915F927234F26E11D66B59E094DAC4D1?network=testnet) |
| Agent saves 0.5 QOR | **allowed** | [`00DA940A…1E7852DD`](https://explore.qore.network/tx/00DA940AD071FB09BFB26A5645AA584E2DB5BF9F25CF033C013F2BD71E7852DD?network=testnet) |
| Agent tries 2 QOR (cap is 1 per save) | **refused by chain**: `per-tx limit 1000000uqor exceeded (attempted 2000000)` | [`7F60E9E7…FDA0A421`](https://explore.qore.network/tx/7F60E9E77BBC1C3694B4DAF23E31728635F37252F515CC4AB533A57DFDA0A421?network=testnet) |
| Agent tries `vault.withdraw()` | **refused by chain**: call not in `allowed_evm_calls` | [`A7C2A8F8…4D58C432`](https://explore.qore.network/tx/A7C2A8F8AB4BE4E8210E8D74404A26C84D0C50DBFAC446D65CC0C32C4D58C432?network=testnet) |

The rule linked above: 0.5 QOR per save suggested, **1 QOR per-save cap**, **3 QOR daily cap**,
only `deposit()` on the vault, expiring 7 days after signing. Mandate hash
`0xe1b13551bd7ec0843b4cf9ca0c926a178cb7ab7a3d5be1787176cdb1614dc624` is in the link tx memo.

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
