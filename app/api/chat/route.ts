import type { ChatTurn } from "@/lib/chat";
import { reply } from "@/lib/llm";

// A reply can include an on-chain agent action, which waits for a block.
export const maxDuration = 60;

export async function POST(request: Request) {
  const body = (await request.json()) as { turns?: ChatTurn[] };
  const turns = (body.turns ?? []).filter(
    (t) =>
      (t.role === "user" || t.role === "assistant") &&
      typeof t.content === "string",
  );
  if (!turns.length || turns.at(-1)?.role !== "user") {
    return Response.json({ error: "Send a message first" }, { status: 400 });
  }
  try {
    return Response.json({ items: await reply(turns) });
  } catch (err) {
    console.error("[chat]", err);
    return Response.json(
      { error: "The agent could not answer. Try again." },
      { status: 502 },
    );
  }
}
