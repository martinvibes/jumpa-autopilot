import { approveRule } from "@/lib/autopilot";
import type { RuleProposal } from "@/lib/chat";

export const maxDuration = 60;

/** The saver taps "Sign & link": sign the mandate, verify it, link the agent on chain. */
export async function POST(request: Request) {
  const { proposal } = (await request.json()) as { proposal?: RuleProposal };
  if (!proposal)
    return Response.json({ error: "Missing rule" }, { status: 400 });
  try {
    return Response.json({ rule: await approveRule(proposal) });
  } catch (err) {
    console.error("[rule]", err);
    const message = err instanceof Error ? err.message : "Signing failed";
    return Response.json(
      { error: `Could not link the rule: ${message}` },
      { status: 502 },
    );
  }
}
