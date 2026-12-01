import { payNow } from "@/lib/autopilot";
import { plainReason } from "@/lib/chat";
import { listPayees } from "@/lib/payees";
import { explorerTx } from "@/lib/qorechain/network";
import { readBody } from "@/lib/wallet-route";

export const maxDuration = 60;

/** Pay now from the Bills screen: the agent signs pay(id), the relayer submits and pays the fee. */
export async function POST(request: Request) {
  const { payeeId, amountQor } = await readBody(request);
  const payee = (await listPayees()).find((p) => p.id === Number(payeeId));
  if (!payee || !amountQor)
    return Response.json(
      { error: "Pick a payee and an amount" },
      { status: 400 },
    );
  try {
    const raw = await payNow(
      { id: payee.id, name: payee.name, wallet: payee.wallet },
      String(amountQor),
      "you",
    );
    const result = {
      ...raw,
      reason: raw.reason ? plainReason(raw.reason, "pay") : undefined,
      explorer: raw.txHash ? explorerTx(raw.txHash) : undefined,
    };
    return Response.json({ result, feeQor: "0" });
  } catch (err) {
    console.error("[payees/pay]", err);
    const message = err instanceof Error ? err.message : "Could not pay";
    return Response.json({ error: message }, { status: 502 });
  }
}
