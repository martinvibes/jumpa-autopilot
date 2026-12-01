import {
  automationView,
  createAutomation,
  readAutomations,
} from "@/lib/automations";
import type { AutomationKind } from "@/lib/chat";

export const maxDuration = 60;

export async function GET() {
  return Response.json({
    automations: (await readAutomations()).map(automationView),
  });
}

/** The saver signs a smart trigger: a sweep `percent`, a `floorQor`, or a safety `belowQor`. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    kind?: AutomationKind;
    percent?: number;
    floorQor?: string;
    belowQor?: string;
  };
  if (!body.kind)
    return Response.json({ error: "Pick a trigger" }, { status: 400 });
  try {
    const automation = await createAutomation({
      kind: body.kind,
      percent: body.percent,
      floorQor: body.floorQor,
      belowQor: body.belowQor,
    });
    return Response.json({ automation: automationView(automation) });
  } catch (err) {
    console.error("[triggers]", err);
    const message = err instanceof Error ? err.message : "Could not start";
    return Response.json({ error: message }, { status: 400 });
  }
}
