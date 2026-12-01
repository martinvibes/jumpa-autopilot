import { runDueAutomations } from "@/lib/automation-runner";
import { runDuePlans } from "@/lib/plan-runner";

export const maxDuration = 60;

/** For hosts without a long-lived server: an external cron calls this; CRON_SECRET guards it when set. */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const results = await runDuePlans();
  return Response.json({ results, triggers: await runDueAutomations() });
}
