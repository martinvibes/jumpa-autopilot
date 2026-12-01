# Jumpa Autopilot

![Jumpa Autopilot: savings on autopilot, limits on chain](docs/cover.png)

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
| Authenticated messaging | the saver's mandate and every savings plan are signed with secp256k1 **and** ML-DSA-87 (QoreSign `signMessage`); the agent verifies them against the key registered on chain (`verifyMessageWithChain`) before it links, and again before every plan run | [`lib/mandate.ts`](lib/mandate.ts), [`lib/plans.ts`](lib/plans.ts) |
| Kill switch | `MsgRevokeAuthenticator`, owner-signed: the agent key stops working as soon as the tx lands | [`lib/qorechain/agent.ts`](lib/qorechain/agent.ts) |
| Scoped EVM window | the saver's own EVM transactions run inside `MsgOpenEVMWindow` grants: one for the vault deploy, one narrowed to the vault address for top-ups | [`lib/qorechain/vault.ts`](lib/qorechain/vault.ts) |
| Post-quantum signatures | saver and relayer register ML-DSA-87 keys; every later tx they send is hybrid-signed | [`lib/qorechain/owner.ts`](lib/qorechain/owner.ts), [`lib/qorechain/relayer.ts`](lib/qorechain/relayer.ts) |

## What's in the app

Autopilot is built from Jumpa's own screens and components, so it feels like the product it would
ship inside.

| Screen | What it does |
| --- | --- |
| `/` Landing | What Autopilot is, how the chain enforces it, and live testnet proof you can open on the explorer |
| `/home` Home | Vault balance, Send · Deposit · Top up · Cash out, the agent's status and today's spend against the daily cap, promo snaps, quick actions (Swap, Naira savings and Cards are marked **Soon**), savings plans and recent activity |
| `/home/chat` Chat | Type, send a **voice note**, or **attach a payslip or statement** and the agent suggests a rule. Replies are short and formatted; every on-chain step shows as a card with its explorer link. Past chats stay under **Recent** |
| `/send` Send | Send QOR to any `qor1…` or `0x…` address, with recent accounts, a review step and a receipt |
| `/receive` Receive | Your address with a QR code and copy button; incoming QOR shows up in Activity |
| `/top-up` · `/cash-out` | Move QOR between your wallet and your savings vault yourself, signed with your own keys |
| `/rules` Rules | The limits that are live on chain, a daily meter, every savings plan, the signed mandate, and **Revoke agent** |
| `/activity` Activity | Every save, refusal, send, receive and rule change, with filters; tap one for its receipt and the tx link |
| `/profile` Me | The saver's addresses and post-quantum key, the agent and relayer keys, and the network (biometrics, recovery phrase and notifications are marked **Soon**) |

What the agent can do from chat:

- **Draft a rule** from plain words ("save 0.5 at a time, never more than 1, for a week") for you to sign.
- **Save now**, within the rule. Ask for more and the chain refuses; the agent explains why in plain words.
- **Run savings plans** ("Holiday: save 0.5 QOR every day until I have 5"). Run as many as you like,
  each with its own amount, rhythm and optional goal. You sign each plan once, in chat or from the
  **New plan** sheet on Home; the agent runs it on its own. All plans share the one daily cap: if a
  run hits it, the plans wait for the 00:00 UTC reset; if the rule no longer allows a plan, it stops
  and says why. Pause, resume or end any plan from chat or its detail sheet, no signature needed.
- **Show** your savings, your plans, your rule and what it has done.
- **Switch itself off** ("revoke the agent"), on chain, in one tap.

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
| Saver revokes the agent (kill switch) | ok | [`C001B534…EC84DD5A`](https://explore.qore.network/tx/C001B534E3B8BE88671EDFEE30BFCAE4911E517A86A933D80C8252EDEC84DD5A?network=testnet) |
| Agent tries to save after the revoke | **refused by chain**: `linked key is unbound or revoked` | [`6913B66B…AE22E1F3`](https://explore.qore.network/tx/6913B66B684F3875804E4C02886E170858BD5383B58C23BBE930B4AFAE22E1F3?network=testnet) |
| Saver signs a new rule and re-links the agent | ok | [`B4060DE9…33BE0764`](https://explore.qore.network/tx/B4060DE9AF3C49256C52DA03693FD174006B531C12D5A91EAD8EEA9133BE0764?network=testnet) |
| Scheduled save, run by the agent on its own | **allowed** | [`B95D2622…64F77506`](https://explore.qore.network/tx/B95D26225DE8511108D6BE245B1D750EA0BA31A1697A522206981B3864F77506?network=testnet) |
| Scheduled save after 3 QOR was already saved that day | **refused by chain**: `daily limit 3000000uqor exceeded: spent 3000000, remaining 0` | [`8F5FB449…FBD20DD1`](https://explore.qore.network/tx/8F5FB4499A66BF6EAB1101601149C87A263A3237B2E5D37E86DB5770FBD20DD1?network=testnet) |
| Saver raises the daily cap to 5 QOR (rule update) | ok | [`984A4977…134F5AD1`](https://explore.qore.network/tx/984A4977C6700C688F4A7FA37A28C581C769E18C5227FE045E90B8F2134F5AD1?network=testnet) |
| Agent saves 0.5 QOR under the new rule | **allowed** | [`5A0E8FFE…940D463E`](https://explore.qore.network/tx/5A0E8FFEDA1F7BE67A7AAB298B2E9B979FA9E5E671DA5BB6880F281A940D463E?network=testnet) |
| Agent tries 2 QOR under the new rule | **refused by chain**: per-save cap still 1 QOR | [`9501CEB0…2AC1E42B`](https://explore.qore.network/tx/9501CEB05C7AEC35BDCBACDA68F0F09FD1B5EDEA94C67CE2A9971B3F2AC1E42B?network=testnet) |

The rule linked above: 0.5 QOR per save suggested, **1 QOR per-save cap**, **3 QOR daily cap**,
only `deposit()` on the vault, expiring 7 days after signing. Mandate hash
`0xe1b13551bd7ec0843b4cf9ca0c926a178cb7ab7a3d5be1787176cdb1614dc624` is in the link tx memo.

The rule live now: 0.5 QOR per save suggested, **1 QOR per-save cap**, **5 QOR daily cap**, only
`deposit()`, agent key expiring 8 Dec 2026. Mandate hash
`0x057e401a9dc2f11f56c31c01f2508292a186b50d56a0d2e40d0d446f73949c44` is in the update tx memo.

## Try it

Requirements: Node 22+, a DeepSeek API key, and testnet QOR from the
[QoreChain Dashboard faucet](https://dashboard.qorechain.io/faucet). Voice notes and attachments
also need an OpenRouter key (`OPENROUTER_API_KEY`); without one, typed chat still works.

```bash
npm install
npm run chain:keys      # creates saver, relayer and agent keys in .env.local and prints addresses
# claim faucet QOR to the relayer address it prints, add DEEPSEEK_API to .env.local
npm run chain:setup     # registers PQC keys, funds the saver, deploys the vault (idempotent)
npm run chain:demo      # scoped top-up, signed mandate, one allowed save, two refused attempts
npm run dev             # landing at http://localhost:3000, the app at /home, chat at /home/chat
```

### Savings plans

`next dev` and `next start` run a small ticker inside the server process (every 15 s, see
[`instrumentation.ts`](instrumentation.ts)) that runs every plan that is due. On a host without a
long-lived process, set `AUTOPILOT_SCHEDULER=off` and call the tick route from a cron instead:

```bash
curl -X POST https://your-host/api/plans/tick -H "Authorization: Bearer $CRON_SECRET"
```

Plans live in `.data/plans.json`. A `.data/schedule.json` from an earlier version becomes one plan,
"Daily savings", the first time the plans are read; its signed instruction carries over unchanged.

`npm run chain:compile` rebuilds the vault artifact from [`contracts/JumpaSavingsVault.sol`](contracts/JumpaSavingsVault.sol).

## Project structure

```
app/                     routes only
  page.tsx               landing
  (app)/                 home, home/chat, rules, activity, profile
  api/chat               one saver message in, agent reply and cards out
  api/rule               "Sign & link": mandate signature, verification, on-chain link
  api/plans              list and sign plans; [id]/ pauses, resumes, ends or removes one; tick/ runs due saves
  api/agent/revoke       the kill switch
  api/voice, attachments voice transcription and file reading (nothing is stored)
components/
  landing/               landing sections; copy in content.ts, testnet proof in proof.ts
  home/ rules/ activity/ profile/   the app's tabs, built from Jumpa's components
  chat/                  chat primitives ported from Jumpa (bubble, composer, voice, attachments)
  autopilot/             the chat screen, its history panel, and its rule, action, savings, plan and revoke cards
  plans/                 the savings plans list, the New plan sheet and each plan's detail sheet
  ui/                    buttons, sheets, icons
contracts/               JumpaSavingsVault.sol and its compiled artifact
lib/
  qorechain/             network, keys, hybrid signers, relayer, agent lane, vault
  autopilot.ts           approve a rule, save, attempt a withdraw, revoke, read savings
  mandate.ts             hybrid signing and on-chain verification of saver messages
  plans.ts               signed savings plans; plan-runner.ts runs the due ones, ticker.ts wakes it
  chat-history.ts        past chats, kept in the browser
  llm.ts                 DeepSeek tool loop; the model never decides what is allowed
  overview.ts            what each tab shows, read from the chain and the local log
  state.ts               local record of the vault, the mandate and agent activity
scripts/                 key generation, testnet setup, end-to-end demo
```

## Honest limitations

- **Testnet only.** QoreChain's authenticator lanes are enabled on testnet; mainnet support is up to the network.
- **Demo wallet keys live in `.env.local` on the server.** In Jumpa, keys are generated and kept on the user's device; this repo keeps them server-side so judges can run it in one command.
- **Target limits apply to contract calls.** `allowedEvmCalls` bounds calls with calldata. A plain value transfer is still bounded by the per-save and daily caps.
- **The daily cap resets per UTC day**, as the chain defines it.
- **One saver per deployment.** The demo keeps its record (vault, mandate, plans, activity) in a
  local `.data/` folder; the chain stays the source of truth for what the agent may do.
- **Voice notes and files are read by a model on OpenRouter** to turn them into text. Nothing is stored.

## Credits

- UI components, design tokens and chat layout are ported from
  [Jumpa](https://github.com/official-jumpa/jumpa-web-app) (MIT, © 2026 Jumpa Technologies Limited).
  Everything QoreChain-related in this repository was written during the fest.
- [`@qorechain/sdk`](https://www.npmjs.com/package/@qorechain/sdk) and
  [`@qorechain/qoresign`](https://www.npmjs.com/package/@qorechain/qoresign): accounts, PQC
  registration, authenticators, spending rules, EVM windows, hybrid message signing.
- [viem](https://viem.sh) for the EVM lane, [CosmJS](https://github.com/cosmos/cosmjs) for broadcasting.
- [DeepSeek](https://deepseek.com) for the chat model, and [OpenRouter](https://openrouter.ai) for
  voice transcription and reading attachments.
- [Geist](https://vercel.com/font) typeface (SIL Open Font License).

## License

[MIT](LICENSE)
