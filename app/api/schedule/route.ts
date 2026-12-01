import {
  readSchedule,
  type Schedule,
  scheduleStatus,
  startSchedule,
  stopSchedule,
} from "@/lib/schedule";

const view = (s: Schedule | null) => (s ? scheduleStatus(s) : null);

export const maxDuration = 60;

export async function GET() {
  return Response.json({ schedule: view(await readSchedule()) });
}

/** The saver signs a standing instruction: save `amountQor` every `everySeconds`. */
export async function POST(request: Request) {
  const body = (await request.json()) as {
    amountQor?: string;
    everySeconds?: number;
  };
  if (!body.amountQor || !body.everySeconds)
    return Response.json(
      { error: "Missing amount or interval" },
      { status: 400 },
    );
  try {
    const schedule = await startSchedule({
      amountQor: body.amountQor,
      everySeconds: body.everySeconds,
    });
    return Response.json({ schedule: scheduleStatus(schedule) });
  } catch (err) {
    console.error("[schedule]", err);
    const message = err instanceof Error ? err.message : "Could not start";
    return Response.json({ error: message }, { status: 400 });
  }
}

export async function DELETE() {
  return Response.json({
    schedule: view(await stopSchedule("Stopped by you")),
  });
}
