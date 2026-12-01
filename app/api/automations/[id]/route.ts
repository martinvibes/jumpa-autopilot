import {
  type AutomationAction,
  automationView,
  changeAutomation,
  removeAutomation,
} from "@/lib/automations";

const ACTIONS: AutomationAction[] = ["pause", "resume", "stop"];

/** Pause, resume or end one smart trigger. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { action } = (await request.json().catch(() => ({}))) as {
    action?: AutomationAction;
  };
  if (!action || !ACTIONS.includes(action))
    return Response.json({ error: "Unknown action" }, { status: 400 });
  try {
    return Response.json({
      automation: automationView(await changeAutomation(id, action)),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not update";
    return Response.json({ error: message }, { status: 400 });
  }
}

/** Takes the trigger off the list; its saves stay in the activity log. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!(await removeAutomation(id)))
    return Response.json(
      { error: "That trigger doesn't exist" },
      { status: 404 },
    );
  return Response.json({ removed: id });
}
