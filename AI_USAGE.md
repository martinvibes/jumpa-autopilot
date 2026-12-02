# AI usage

Jumpa Autopilot was built with AI tools, and it is an AI agent itself. This file covers both.

## Tools used to build it

| Tool | What it did |
| --- | --- |
| [Claude Code](https://claude.com/claude-code) (Anthropic) | Coding agent for most of the repo: the Next.js app, the two Solidity contracts, the QoreChain integration (`@qorechain/sdk`, `@qorechain/qoresign`), the setup and demo scripts, and the README. It also built the demo video and the cover image. |
| [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (open-source TTS) | The demo video's voiceover. |
| [Parakeet](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2) (NVIDIA, speech recognition) | Word timings, so captions and animation land on the voiceover. |

## How a person stayed in charge

- A person set the product direction and the rules the agent has to live under, and reviewed
  each change before it was committed.
- The screens reuse [Jumpa](https://usejumpa.com)'s existing design and components, made by
  Jumpa's team. They were ported, not generated.
- Every on-chain claim in the README was run on the qorechain-diana testnet, and its tx hash links
  to the explorer so it can be checked.
- Testnet keys live only in the gitignored `.env.local` and are never committed.

## AI inside the product

- **Chat agent:** a [DeepSeek](https://deepseek.com) model with tools for saving, paying, plans,
  triggers and payees ([`lib/llm.ts`](lib/llm.ts)).
- **Voice notes and files:** a multimodal model on [OpenRouter](https://openrouter.ai) turns them
  into text. Nothing is stored.

The model is never trusted with limits. It can only ask; QoreChain decides. The saver signs the
rule with secp256k1 and ML-DSA-87, and the chain enforces it on the agent's key: a cap per move,
a cap per day, only `deposit()` on the vault and `pay()` on AutoPay, approved payees only, an
expiry date, and a revoke switch. If the model is wrong, confused or prompt-injected, the chain
refuses the transaction, and the app shows the chain's verdict rather than the model's.
