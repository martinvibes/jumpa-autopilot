import { changePlan, type PlanAction, planView, removePlan } from "@/lib/plans";

const ACTIONS: PlanAction[] = ["pause", "resume", "stop"];

/** Pause, resume or end one plan. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { action } = (await request.json().catch(() => ({}))) as {
    action?: PlanAction;
  };
  if (!action || !ACTIONS.includes(action))
    return Response.json({ error: "Unknown action" }, { status: 400 });
  try {
    return Response.json({ plan: planView(await changePlan(id, action)) });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not update";
    return Response.json({ error: message }, { status: 400 });
  }
}

/** Ends the plan if it is still open, then takes it off the list. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!(await removePlan(id)))
    return Response.json({ error: "That plan doesn't exist" }, { status: 404 });
  return Response.json({ removed: id });
}
