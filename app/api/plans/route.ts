import { createPlan, planView, readPlans } from "@/lib/plans";

export const maxDuration = 60;

export async function GET() {
  return Response.json({ plans: (await readPlans()).map(planView) });
}

/** The saver signs a plan: save `amountQor` every `everySeconds`, optionally up to `goalQor`. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    name?: string;
    amountQor?: string;
    everySeconds?: number;
    goalQor?: string;
  };
  if (!body.name || !body.amountQor || !body.everySeconds)
    return Response.json(
      { error: "Missing a name, amount or how often" },
      { status: 400 },
    );
  try {
    const plan = await createPlan({
      name: body.name,
      amountQor: body.amountQor,
      everySeconds: body.everySeconds,
      goalQor: body.goalQor || undefined,
    });
    return Response.json({ plan: planView(plan) });
  } catch (err) {
    console.error("[plans]", err);
    const message = err instanceof Error ? err.message : "Could not start";
    return Response.json({ error: message }, { status: 400 });
  }
}
