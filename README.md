# Jumpa Autopilot

![Jumpa Autopilot: money on autopilot, limits on chain](docs/cover.png)

**A chat-first money agent that saves and pays for you, within limits enforced by QoreChain, not by the AI.**

**Live demo:** [jumpa-autopilot-production.up.railway.app](https://jumpa-autopilot-production.up.railway.app)
on QoreChain testnet. Every visitor shares one demo saver, so changing the rule, editing payees,
revoking the agent and sending from the wallet are switched off there; chatting, saving and paying
are live.

You tell the agent what to save and who to pay, in plain words. It drafts a rule, you sign that
rule with a post-quantum key, and the chain stores it. From then on the agent saves into your vault
and pays the payees you approved, on its own: never more than the per-move cap, never more than the
daily cap, never after its key expires, and no contract call except `deposit()` on your vault and
`pay()` on your AutoPay contract. If the model is wrong, confused or prompt-injected, the chain
refuses the transaction.

Built for the QoreChain Developer Fest, **Post-Quantum AI Agents** track.

## Why it exists

[Jumpa](https://usejumpa.com) is a live, mobile-first wallet where people send, swap, save and
spend from one conversation ("Chat, Don't Tap"). The obvious next step is an agent that acts for
the user without asking every time: put money aside, pay the electricity bill, send Mum her monthly
allowance. The hard part is trust: an LLM should never be the thing that decides how much of
someone's money it may move, or where it goes.

Autopilot puts that decision on chain:

- the **user** decides the limits and the payees, and signs them with a key that stays safe after Q-Day;
- the **chain** enforces them on every transaction;
- the **agent** only proposes and executes, and reports what the chain said.

## How QoreChain enforces it

| Requirement | What Autopilot uses | Where |
| --- | --- | --- |
| Smart-account spending rules | `MsgUpdateSpendingRules` + `MsgRegisterAuthenticator`, sent as one owner-signed tx | [`lib/qorechain/agent.ts`](lib/qorechain/agent.ts) |
| Value limits | `perTxLimit` (per save or payment) and `dailyLimit` (per UTC day), in uqor | same |
| Target limits | `allowedEvmCalls: ["<vault>/0xd0e30db0", "<autopay>/0xc290d691"]`: the agent's only contract calls are `deposit()` and `pay(uint256)` | same |
| Approved payees | [`JumpaAutoPay`](contracts/JumpaAutoPay.sol): only the owner can add a payee or change its max; `pay(id)` reverts with `UnknownPayee`, `PayeeInactive` or `OverPayeeLimit` | [`lib/qorechain/autopay.ts`](lib/qorechain/autopay.ts), [`lib/payees.ts`](lib/payees.ts) |
| Duration limits | the agent key's `expiryUnix` | [`lib/qorechain/agent.ts`](lib/qorechain/agent.ts) |
| Transaction limits | each agent execution carries a per-key nonce the chain checks and consumes, so a signed request runs once; every owner EVM window caps its own transaction count (`maxTxs`) | same, and [`lib/qorechain/vault.ts`](lib/qorechain/vault.ts) |
| Authenticated messaging | the mandate, every plan and every smart trigger are signed with secp256k1 **and** ML-DSA-87 (QoreSign `signMessage`); the agent verifies them against the key registered on chain (`verifyMessageWithChain`) before it links, and again before every run | [`lib/mandate.ts`](lib/mandate.ts), [`lib/plans.ts`](lib/plans.ts), [`lib/automations.ts`](lib/automations.ts) |
| Kill switch | `MsgRevokeAuthenticator`, owner-signed: the agent key stops working as soon as the tx lands, and every plan and trigger stops | [`lib/autopilot.ts`](lib/autopilot.ts) |
| Scoped EVM window | the owner's own EVM transactions run inside `MsgOpenEVMWindow` grants: one per contract deploy, one narrowed to the vault for top-ups, one narrowed to AutoPay for each payee change | [`lib/qorechain/vault.ts`](lib/qorechain/vault.ts), [`lib/qorechain/autopay.ts`](lib/qorechain/autopay.ts) |
| Post-quantum signatures | saver and relayer register ML-DSA-87 keys; every later tx they send is hybrid-signed | [`lib/qorechain/owner.ts`](lib/qorechain/owner.ts), [`lib/qorechain/relayer.ts`](lib/qorechain/relayer.ts) |

## What's in the app

Autopilot is built from Jumpa's own screens and components, so it feels like the product it would
ship inside.

| Screen | What it does |
| --- | --- |
| `/` Landing | What Autopilot is, how the chain enforces it, and live testnet proof you can open on the explorer |
| `/home` Home | Vault balance, Send · Deposit · Top up · Cash out, the agent's status and today's use of the daily cap, promo snaps, quick actions (Save now, New plan, **Pay bills**, Rules, Activity), plans and recent activity, and a **live notifications bell** |
| `/home/chat` Chat | Type, send a **voice note**, or **attach a payslip or a bill** and the agent suggests a rule, a payee or a plan. Every on-chain step shows as a card with its explorer link. Past chats stay under **Recent** |
| `/bills` Bills & payees | The AutoPay contract, your approved payees (each with its own max per payment), **Add payee**, payment plans, and **Pay now** with a review step and receipt |
| `/send` · `/receive` | Send QOR to any `qor1…` or `0x…` address; your address with a QR code. Incoming QOR shows up in Activity |
| `/top-up` · `/cash-out` | Move QOR between your wallet and your savings vault yourself, signed with your own keys |
| `/rules` Rules | The limits live on chain, both allowed calls, a daily meter, every plan, **smart triggers**, approved payees, the signed mandate, and **Revoke agent** |
| `/activity` Activity | Every save, payment, refusal, send, receive and rule change, with filters; tap one for its receipt and the tx link |
| `/notifications` | Every agent move, refusal, rule and plan change, with Jumpa's Transactions and Activities tabs, unread dots and Read All |
| `/profile` Me | The saver's addresses and post-quantum key, the agent and relayer keys, and the network |

What the agent can do from chat:

- **Draft a rule** from plain words ("save 0.5 at a time, never more than 2, for a week") for you to sign.
- **Save now** and **pay now**, within the rule. Ask for more and the chain refuses; ask it to pay
  someone you never approved and AutoPay refuses. The agent explains why in plain words.
- **Approve payees** ("add my water bill, max 1 QOR a payment"): it drafts the payee and you sign.
- **Run plans**: "Holiday: save 0.5 QOR every day until I have 5", or "pay Mum 0.5 QOR every month".
  Run as many as you like; you sign each once and the agent runs it on its own. Saves and payments
  share the one daily cap: if a run hits it, plans wait for the 00:00 UTC reset.
- **Set smart triggers** that react to your wallet instead of a clock:
  - **Payday sweep** saves a share of each transfer that comes in, once per transfer;
  - **Keep a floor** saves whatever sits above a balance you pick, checked every 5 minutes;
  - **Safety stop** pauses every running plan if your wallet drops below a line, checked every minute.
- **Show** your savings, payees, plans, triggers, rule and what it has done.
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

    Saver->>Chat: "Save 0.5 QOR at a time, max 2 per move, for a week"
    Chat->>Agent: propose_rule
    Agent-->>Chat: rule card (caps, calls, expiry)
    Saver->>Wallet: Sign & link
    Wallet->>Wallet: sign mandate (secp256k1 + ML-DSA-87)
    Wallet->>Chain: verify signature against registered ML-DSA-87 key
    Wallet->>Chain: [UpdateSpendingRules, RegisterAuthenticator] + mandate hash in memo
    Saver->>Chat: "Pay my electricity bill 1 QOR"
    Agent->>Agent: sign auth digest with agent key
    Agent->>Relayer: MsgExecuteEVM (AutoPay.pay(1), 1 QOR)
    Relayer->>Chain: broadcast, hybrid-signed, pays the fee
    Chain-->>Chat: allowed, tx hash
    Saver->>Chat: "Pay my rent 3 QOR"
    Relayer->>Chain: MsgExecuteEVM (AutoPay.pay(2), 3 QOR)
    Chain-->>Chat: refused, over the per-move limit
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
| AutoPay (`JumpaAutoPay`) | [`0x6d2a198fc8dcca3eeee0fc85e8a0d3b8f29aefc8`](https://explore.qore.network/address/0x6d2a198fc8dcca3eeee0fc85e8a0d3b8f29aefc8?network=testnet) |

### Setup, savings and the kill switch

| Step | Result | Transaction |
| --- | --- | --- |
| Relayer funds the saver (hybrid-signed) | ok | [`E668B034…2A8CBF6C`](https://explore.qore.network/tx/E668B034D00AFB5813C7C1C5B8C6F8444660FA4A74A1E0168C8E5DD52A8CBF6C?network=testnet) |
| Saver registers its ML-DSA-87 key | ok | [`E0B6ABFF…DDA91952`](https://explore.qore.network/tx/E0B6ABFF5BAB8C4DDA5985B785F4112BF3B2892D72AD155C8C6BA4ECDDA91952?network=testnet) |
| Vault deploy inside a one-tx EVM window | ok | window [`C4C9B0B9…D90C373C`](https://explore.qore.network/tx/C4C9B0B9FED0E4AF80E2B7E34AC990208A63F47596CAAC9C87F2756DD90C373C?network=testnet), deploy [`0x4561093b…32187973`](https://explore.qore.network/tx/0x4561093b5028e4ad591c11ce2d112b754ab812aeb48ea26e36c4aafb32187973?network=testnet) |
| Saver top-up through a window scoped to the vault | ok | window [`AD44985D…6A50C0C7`](https://explore.qore.network/tx/AD44985D4FB19305CC943F90EBC5A1403736B8751ADCED7E6666A6CD6A50C0C7?network=testnet), deposit [`0xa82be705…689979e8`](https://explore.qore.network/tx/0xa82be70558cae58b0586b2c1c8906c96d430927dfca6f689e2418c3c689979e8?network=testnet) |
| Signed mandate + agent linked with spending rule | ok | [`EB114B48…94DAC4D1`](https://explore.qore.network/tx/EB114B484379BABAA0D0106FD15B23CD915F927234F26E11D66B59E094DAC4D1?network=testnet) |
| Agent saves 0.5 QOR | **allowed** | [`00DA940A…1E7852DD`](https://explore.qore.network/tx/00DA940AD071FB09BFB26A5645AA584E2DB5BF9F25CF033C013F2BD71E7852DD?network=testnet) |
| Agent tries 2 QOR (cap was 1 per save) | **refused by chain**: `per-tx limit 1000000uqor exceeded (attempted 2000000)` | [`7F60E9E7…FDA0A421`](https://explore.qore.network/tx/7F60E9E77BBC1C3694B4DAF23E31728635F37252F515CC4AB533A57DFDA0A421?network=testnet) |
| Agent tries `vault.withdraw()` | **refused by chain**: call not in `allowed_evm_calls` | [`A7C2A8F8…4D58C432`](https://explore.qore.network/tx/A7C2A8F8AB4BE4E8210E8D74404A26C84D0C50DBFAC446D65CC0C32C4D58C432?network=testnet) |
| Saver revokes the agent (kill switch) | ok | [`C001B534…EC84DD5A`](https://explore.qore.network/tx/C001B534E3B8BE88671EDFEE30BFCAE4911E517A86A933D80C8252EDEC84DD5A?network=testnet) |
| Agent tries to save after the revoke | **refused by chain**: `linked key is unbound or revoked` | [`6913B66B…AE22E1F3`](https://explore.qore.network/tx/6913B66B684F3875804E4C02886E170858BD5383B58C23BBE930B4AFAE22E1F3?network=testnet) |
| Saver signs a new rule and re-links the agent | ok | [`B4060DE9…33BE0764`](https://explore.qore.network/tx/B4060DE9AF3C49256C52DA03693FD174006B531C12D5A91EAD8EEA9133BE0764?network=testnet) |
| Scheduled save, run by the agent on its own | **allowed** | [`B95D2622…64F77506`](https://explore.qore.network/tx/B95D26225DE8511108D6BE245B1D750EA0BA31A1697A522206981B3864F77506?network=testnet) |
| Scheduled save after 3 QOR was already saved that day | **refused by chain**: `daily limit 3000000uqor exceeded: spent 3000000, remaining 0` | [`8F5FB449…FBD20DD1`](https://explore.qore.network/tx/8F5FB4499A66BF6EAB1101601149C87A263A3237B2E5D37E86DB5770FBD20DD1?network=testnet) |

### AutoPay

| Step | Result | Transaction |
| --- | --- | --- |
| AutoPay deploy inside a one-tx EVM window | ok | window [`9D5D1B7E…038B79D5`](https://explore.qore.network/tx/9D5D1B7E0C6BFF4FF1147ACD373E21EC5BE626B7F8E5F4DA4F27B312038B79D5?network=testnet), deploy [`0x74f0652c…c381eb54`](https://explore.qore.network/tx/0x74f0652c76329c85ab2314f89109eca8f67a06c4b3275894dc346ccec381eb54?network=testnet) |
| Saver signs the new rule: 2 QOR per move, 10 QOR a day, `deposit()` **and** `pay()` | ok | [`0C3E1B85…1DC3757C`](https://explore.qore.network/tx/0C3E1B85C3BCE67C66204C81969A53B27113CF9E259346F67DEDE2E01DC3757C?network=testnet) |
| Saver approves four payees (Electricity bill max 1.5, Rent max 5, Home internet max 1, Mum max 1) | ok | [`0x734a24ed`](https://explore.qore.network/tx/0x734a24edd90d9486d0c9eb7f5b18e947238fe05f181f8a0afc33b838443f623c?network=testnet), [`0xafe273ea`](https://explore.qore.network/tx/0xafe273eaea6579cd8369af7e1ab3bb2606c1cbeaf3a1ad44c25ad77eaa51478c?network=testnet), [`0x85b33b19`](https://explore.qore.network/tx/0x85b33b19423fce76b17ebe611f246cb611dcb28a5d73435f2fa6202026e4d3a5?network=testnet), [`0xa9815af1`](https://explore.qore.network/tx/0xa9815af1328f45d80196c9aea53d06729f0b6bd4d8a1310955a89cb97013fd82?network=testnet) |
| Agent pays the electricity bill 1 QOR | **allowed** | [`FCA02881…EA9EAE54`](https://explore.qore.network/tx/FCA028810850AB77106AE3483F8CC31A2A357D084FE35F8E2E62B070EA9EAE54?network=testnet) |
| Agent pays from chat ("pay my electricity bill 0.1 QOR now") | **allowed** | [`41B225C1…877A32A8`](https://explore.qore.network/tx/41B225C18C94872EF44A9E1E265E05229011C6FE3A2B683A06F87DD5877A32A8?network=testnet) |
| Payment plan "Mum monthly" runs on its own: 0.5 QOR | **allowed** | [`2C90E553…D467D03F`](https://explore.qore.network/tx/2C90E55388C5985A6D2C994B823EB08D2E14C4D0C7BE4C307FC102A9D467D03F?network=testnet) |
| Agent tries to pay payee #99, never approved | **refused by AutoPay**: `UnknownPayee` | [`E0817233…7202F6F5`](https://explore.qore.network/tx/E08172330A7ED6DDDC4F3291D2729FA360C18A0AD08727C9AE0213DF7202F6F5?network=testnet) |
| Agent tries 1.5 QOR to Home internet (max 1) | **refused by AutoPay**: `OverPayeeLimit` | [`3C6FD02C…7DEFACC2`](https://explore.qore.network/tx/3C6FD02CE223D816C64531B3B0C28D8283DDED67DD8593F2FB10DB5A7DEFACC2?network=testnet) |
| Agent tries 3 QOR to Rent (payee max 5, rule cap 2) | **refused by chain**: `per-tx limit 2000000uqor exceeded (attempted 3000000)` | [`36A39EAE…B6F8AA73`](https://explore.qore.network/tx/36A39EAEF7384BCA335C15C2F5B21D17D02E103BC3217ACD61731496B6F8AA73?network=testnet) |

### Smart triggers

| Step | Result | Transaction |
| --- | --- | --- |
| A payday lands: 1 QOR from another account (test transfer from the relayer) | ok | [`769F8979…50EF1AA1`](https://explore.qore.network/tx/769F8979DB070A8D186F59B9187C07A1DA1A5D9EE82BEED3374E3DF950EF1AA1?network=testnet) |
| Payday sweep saves 20% of it, once | **allowed** | [`8A626884…3362372D`](https://explore.qore.network/tx/8A626884D6DFCEEBB821C924EFEFC76E23C029ED6C07AD3ABFE743F23362372D?network=testnet) |
| Keep a floor saves what sits above 19.5 QOR | **allowed** | [`9BFEDE7E…C3FCAB0E`](https://explore.qore.network/tx/9BFEDE7EC190498EF40893F1E6750499DB62D96730F17E6BBEC73A80C3FCAB0E?network=testnet) |
| A plan saves 0.1 QOR; Safety stop (25 QOR) then pauses it with "wallet at 19.4 QOR" | **allowed**, then paused | [`17A77193…6D9E63C0`](https://explore.qore.network/tx/17A77193F2A5EFEFB48A2E0D516AE5607423977CA6A80409AECA163A6D9E63C0?network=testnet) |
| A bigger payday: 11 QOR | ok | [`A3DA53E5…545734F4`](https://explore.qore.network/tx/A3DA53E56E54F9E54139797FB601D88A4B34871BCFDEAE3AF097DB10545734F4?network=testnet) |
| Payday sweep asks for 2.2 QOR, over the 2 QOR cap; the trigger never shrinks it | **refused by chain**: per-tx limit | [`A46AD3C6…B63A9822`](https://explore.qore.network/tx/A46AD3C6348912AF58BD5BBEAC6AFA76056C2266AC97F015B938332AB63A9822?network=testnet) |
| Keep a floor asks for 10.4 QOR; refused, then pauses itself and says why | **refused by chain**: per-tx limit | [`AE26E9E8…3CF8CD45`](https://explore.qore.network/tx/AE26E9E83F37E48F180A49089E8C7DEB793F667B66BE0F2CB70434403CF8CD45?network=testnet) |

The rule live now: **2 QOR per save or payment**, **10 QOR a day**, only `deposit()` on the vault
and `pay()` on AutoPay, agent key expiring 8 Dec 2026, 14:36 UTC. Signed on 2 Dec 2026, 14:20 UTC;
mandate hash `0x268d13ca386c09316ebe10f129f266cb094f71f42c7db58dd2bb060b9916362e` is in the memo of link tx
[`24D02CEE…3BF27CD387`](https://explore.qore.network/tx/24D02CEE17F1D1C5E89663A3EC4B80B89C4620EF786E9F255954EE3BF27CD387?network=testnet).

## Try it

Requirements: Node 22+, a DeepSeek API key, and testnet QOR from the
[QoreChain Dashboard faucet](https://dashboard.qorechain.io/faucet). Voice notes and attachments
also need an OpenRouter key (`OPENROUTER_API_KEY`); without one, typed chat still works.

```bash
npm install
npm run chain:keys      # creates saver, relayer, agent and stand-in payee keys in .env.local, prints addresses
# claim faucet QOR to the relayer address it prints, add DEEPSEEK_API to .env.local
npm run chain:setup     # registers PQC keys, funds the saver, deploys the vault and AutoPay (idempotent)
npm run chain:demo      # scoped top-up, signed mandate, one allowed save, two refused attempts
npm run dev             # landing at http://localhost:3000, the app at /home, chat at /home/chat
```

### Plans and triggers

`next dev` and `next start` run a small ticker inside the server process (every 15 s, see
[`instrumentation.ts`](instrumentation.ts)) that runs every plan that is due, then every smart
trigger. On a host without a long-lived process, set `AUTOPILOT_SCHEDULER=off` and call the tick
route from a cron instead:

```bash
curl -X POST https://your-host/api/plans/tick -H "Authorization: Bearer $CRON_SECRET"
```

Plans live in `.data/plans.json`, triggers in `.data/automations.json`, payees in
`.data/payees.json` (the chain holds each payee's address and max; the file keeps its name).

`npm run chain:compile` rebuilds both contract artifacts from [`contracts/`](contracts).

## Project structure

```
app/                     routes only
  page.tsx               landing
  (app)/                 home, home/chat, bills, rules, activity, notifications, profile, send, receive
  api/chat               one saver message in, agent reply and cards out
  api/rule               "Sign & link": mandate signature, verification, on-chain link
  api/plans              list and sign plans; [id]/ pauses, resumes or ends one; tick/ runs due plans and triggers
  api/payees             approve, change or remove a payee; pay/ pays one now
  api/automations        sign and manage smart triggers
  api/notifications      read state for the bell
  api/agent/revoke       the kill switch
  api/voice, attachments voice transcription and file reading (nothing is stored)
components/
  landing/               landing sections; copy in content.ts, testnet proof in proof.ts
  home/ rules/ activity/ profile/   the app's tabs, built from Jumpa's components
  payees/                Bills & payees: list, Add payee, payee detail, Pay now
  triggers/              Smart triggers: list, New trigger, trigger detail
  notifications/         the bell, the list, the detail sheet
  wallet/ transfer/      Send, Receive, Top up and Cash out, with Jumpa's amount, review and success steps
  chat/                  chat primitives ported from Jumpa (bubble, composer, voice, attachments)
  autopilot/             the chat screen and its rule, action, payee, plan, trigger and revoke cards
  plans/                 the plans list, the New plan sheet and each plan's detail sheet
  ui/                    buttons, sheets, form fields, icons
contracts/               JumpaSavingsVault.sol, JumpaAutoPay.sol and their compiled artifacts
lib/
  qorechain/             network, keys, hybrid signers, relayer, agent lane, vault, AutoPay
  autopilot.ts           approve a rule, save, pay, attempt a withdraw, revoke, read savings
  mandate.ts             hybrid signing and on-chain verification of saver messages
  plans.ts               signed plans; plan-runner.ts runs the due ones, ticker.ts wakes it
  automations.ts         signed smart triggers; automation-runner.ts checks and runs them
  payees.ts              approved payees: the chain's half read fresh, names kept locally
  notifications.ts       the bell and the notifications screen, built from the activity feed
  llm.ts                 DeepSeek tool loop; the model never decides what is allowed
  overview.ts            what each tab shows, read from the chain and the local log
  state.ts               local record of the contracts, the mandate and agent activity
scripts/                 key generation, testnet setup, end-to-end demo
```

## Honest limitations

- **Testnet only.** QoreChain's authenticator lanes are enabled on testnet; mainnet support is up to the network.
- **Demo wallet keys live in `.env.local` on the server.** In Jumpa, keys are generated and kept on
  the user's device; this repo keeps them server-side so judges can run it in one command.
- **A plain QOR send is held only by the caps.** `allowedEvmCalls` bounds calls that carry calldata.
  We tested it: the agent key sent 0.1 QOR with no calldata to a random address and the chain
  allowed it ([`060229F4…27888581`](https://explore.qore.network/tx/060229F476B416638AA101F91D6C9079719BD81F9E83353B6267136727888581?network=testnet)),
  as QoreChain's docs describe. So a stolen agent key could move at most the per-move cap per
  transaction and the daily cap per day, until you revoke it or it expires. Contract calls stay
  limited to `deposit()` and `pay()`.
- **Payees on testnet are stand-ins.** A payee added without an address gets one derived from
  `DEMO_BILLERS_MNEMONIC`, so test payments stay recoverable. Each is marked "testnet stand-in".
- **"Monthly" is every 30 days**, not a calendar month. **The daily cap resets per UTC day**, as the chain defines it.
- **One saver per deployment.** The demo keeps its record (contracts, mandate, plans, triggers,
  payee names, activity) in a local `.data/` folder; the chain stays the source of truth for what
  the agent may do and who it may pay.
- **Voice notes and files are read by a model on OpenRouter** to turn them into text. Nothing is stored.

## Credits

- UI components, design tokens and chat layout are ported from
  [Jumpa](https://github.com/official-jumpa/jumpa-web-app) (MIT, © 2026 Jumpa Technologies Limited).
  Everything QoreChain-related in this repository was written during the fest.
- [`@qorechain/sdk`](https://www.npmjs.com/package/@qorechain/sdk) and
  [`@qorechain/qoresign`](https://www.npmjs.com/package/@qorechain/qoresign): accounts, PQC
  registration, authenticators, spending rules, EVM windows, hybrid message signing.
- QoreChain logo and QOR mark from the [QoreChain press kit](https://www.qorechain.io/press).
- [viem](https://viem.sh) for the EVM lane, [CosmJS](https://github.com/cosmos/cosmjs) for broadcasting.
- [DeepSeek](https://deepseek.com) for the chat model, and [OpenRouter](https://openrouter.ai) for
  voice transcription and reading attachments.
- [Geist](https://vercel.com/font) typeface (SIL Open Font License).

## License

[MIT](LICENSE)
