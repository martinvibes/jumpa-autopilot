import { removePayee, updatePayeeMax } from "@/lib/payees";

export const maxDuration = 60;

/** The saver signs a new most-per-payment: `{ maxQor }`. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { maxQor } = (await request.json().catch(() => ({}))) as {
    maxQor?: string;
  };
  if (!maxQor)
    return Response.json({ error: "Missing the new max" }, { status: 400 });
  try {
    return Response.json({ payee: await updatePayeeMax(Number(id), maxQor) });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not update";
    return Response.json({ error: message }, { status: 400 });
  }
}

/** The saver removes a payee; AutoPay turns it off on chain. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    return Response.json(await removePayee(Number(id)));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not remove";
    return Response.json({ error: message }, { status: 400 });
  }
}
