import {
  attemptWithdraw,
  normaliseProposal,
  saveNow,
  savingsSnapshot,
} from "@/lib/autopilot";
import type { ChatItem, ChatTurn } from "@/lib/chat";

const SYSTEM = `You are Jumpa Autopilot, a savings agent inside Jumpa, a chat-first wallet.
You move the saver's QOR (QoreChain testnet) into their savings vault, within a rule they sign.

How it works:
- To set up or change the rule, call propose_rule. The saver then taps "Sign & link"; their wallet signs the rule with a post-quantum key and the chain stores it. Never claim a rule is active until they have signed.
- To save, call save_now. To take money out of the vault, call withdraw_savings.
- You never decide whether an action is allowed. Always make the call and report what the chain said. The chain, not you, enforces the limits, so do not refuse or shrink an amount yourself.
- For balances or the current rule, call show_savings.

Style: short, warm, plain English, at most two sentences. Amounts in QOR. No markdown headings.`;

const TOOLS = [
  {
    type: "function",
    function: {
      name: "propose_rule",
      description:
        "Draft the savings rule the saver will sign. Defaults: per-save cap = 2x the save amount, daily cap = 3x the per-save cap, 7 days.",
      parameters: {
        type: "object",
        properties: {
          save_qor: {
            type: "string",
            description: 'Amount for each save, e.g. "0.5"',
          },
          per_save_cap_qor: {
            type: "string",
            description: "Most the agent may move in one save",
          },
          daily_cap_qor: {
            type: "string",
            description: "Most the agent may move per UTC day",
          },
          days: {
            type: "number",
            description: "How long the agent key stays valid, 1-30",
          },
        },
        required: ["save_qor", "per_save_cap_qor", "daily_cap_qor", "days"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "save_now",
      description:
        "Move QOR from the saver's wallet into the vault through the agent key.",
      parameters: {
        type: "object",
        properties: { amount_qor: { type: "string" } },
        required: ["amount_qor"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "withdraw_savings",
      description: "Ask the agent to take QOR out of the vault.",
      parameters: {
        type: "object",
        properties: { amount_qor: { type: "string" } },
        required: ["amount_qor"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "show_savings",
      description:
        "Read the vault balance, wallet balance and current rule from chain.",
      parameters: { type: "object", properties: {} },
    },
  },
] as const;

interface ToolCall {
  id: string;
  function: { name: string; arguments: string };
}

interface ModelMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
}

async function complete(messages: ModelMessage[], withTools: boolean) {
  const res = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.DEEPSEEK_API}`,
    },
    body: JSON.stringify({
      model: process.env.DEEPSEEK_MODEL || "deepseek-chat",
      messages,
      temperature: 0.3,
      max_tokens: 400,
      ...(withTools ? { tools: TOOLS, tool_choice: "auto" } : {}),
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Model error ${res.status}`);
  const data = (await res.json()) as { choices: { message: ModelMessage }[] };
  return data.choices[0].message;
}

/** Runs one tool and returns the card to show plus what the model reads back. */
async function runTool(
  call: ToolCall,
): Promise<{ card?: ChatItem; result: unknown }> {
  const args = JSON.parse(call.function.arguments || "{}");
  try {
    switch (call.function.name) {
      case "propose_rule": {
        const proposal = normaliseProposal({
          saveQor: String(args.save_qor),
          perSaveCapQor: String(args.per_save_cap_qor),
          dailyCapQor: String(args.daily_cap_qor),
          days: Number(args.days),
        });
        return {
          card: { kind: "rule", proposal },
          result: {
            drafted: proposal,
            status: "waiting for the saver to sign",
          },
        };
      }
      case "save_now": {
        const result = await saveNow(String(args.amount_qor));
        return { card: { kind: "action", result }, result };
      }
      case "withdraw_savings": {
        const result = await attemptWithdraw(String(args.amount_qor));
        return { card: { kind: "action", result }, result };
      }
      case "show_savings": {
        const snapshot = await savingsSnapshot();
        return { card: { kind: "savings", snapshot }, result: snapshot };
      }
    }
    return { result: { error: "Unknown tool" } };
  } catch (err) {
    return {
      result: { error: err instanceof Error ? err.message : String(err) },
    };
  }
}

/** One saver message in, the agent's reply (text plus any cards) out. */
export async function reply(turns: ChatTurn[]): Promise<ChatItem[]> {
  const messages: ModelMessage[] = [
    { role: "system", content: SYSTEM },
    ...turns.slice(-12),
  ];
  const first = await complete(messages, true);
  const calls = first.tool_calls ?? [];
  if (!calls.length)
    return [{ kind: "text", text: first.content ?? "", reveal: true }];

  const cards: ChatItem[] = [];
  messages.push({
    role: "assistant",
    content: first.content ?? "",
    tool_calls: calls,
  });
  for (const call of calls) {
    const { card, result } = await runTool(call);
    if (card) cards.push(card);
    messages.push({
      role: "tool",
      tool_call_id: call.id,
      content: JSON.stringify(result),
    });
  }
  const second = await complete(messages, false);
  return [{ kind: "text", text: second.content ?? "", reveal: true }, ...cards];
}
