import { MoveFailedError, type MoveOutcome, WalletError } from "@/lib/wallet";

/** Runs a money move for a route: the outcome, or an error the screen can show as-is. */
export async function moveResponse(
  label: string,
  move: () => Promise<MoveOutcome>,
): Promise<Response> {
  try {
    return Response.json(await move());
  } catch (err) {
    if (err instanceof WalletError)
      return Response.json({ error: err.message }, { status: 400 });
    if (err instanceof MoveFailedError)
      return Response.json({ error: err.message }, { status: 502 });
    console.error(`[${label}]`, err);
    return Response.json(
      { error: "Couldn't reach QoreChain. Nothing was sent; try again." },
      { status: 502 },
    );
  }
}

/** The JSON body, or an empty object when there is none. */
export async function readBody(
  request: Request,
): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    return {};
  }
}
