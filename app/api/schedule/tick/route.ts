import { runDueSave } from "@/lib/schedule-runner";

export const maxDuration = 60;

/** For hosts without a long-lived server: an external cron calls this; CRON_SECRET guards it when set. */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return Response.json({ result: await runDueSave() });
}
