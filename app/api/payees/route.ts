import { addPayee, listPayees } from "@/lib/payees";
import { explorerTx } from "@/lib/qorechain/network";

export const maxDuration = 60;

export async function GET() {
  return Response.json({ payees: await listPayees() });
}

/** The saver signs to approve a payee: `{ name, category, wallet?, maxQor }`. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    name?: string;
    category?: string;
    wallet?: string;
    maxQor?: string;
  };
  if (!body.name || !body.maxQor)
    return Response.json(
      { error: "Missing a name or the most per payment" },
      { status: 400 },
    );
  try {
    const payee = await addPayee({
      name: body.name,
      category: body.category,
      wallet: body.wallet,
      maxQor: body.maxQor,
    });
    return Response.json({
      payee,
      explorer: explorerTx(payee.addTx),
    });
  } catch (err) {
    console.error("[payees]", err);
    const message = err instanceof Error ? err.message : "Could not add";
    return Response.json({ error: message }, { status: 400 });
  }
}
