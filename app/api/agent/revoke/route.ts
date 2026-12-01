import { revokeAgent } from "@/lib/autopilot";

export const maxDuration = 60;

/** The kill switch: the saver's wallet revokes the agent key on chain. */
export async function POST() {
  try {
    return Response.json(await revokeAgent());
  } catch (err) {
    console.error("[revoke]", err);
    const message = err instanceof Error ? err.message : "Revoke failed";
    return Response.json(
      { error: `Could not revoke the agent: ${message}` },
      { status: /already off/i.test(message) ? 409 : 502 },
    );
  }
}
