import { sendQor } from "@/lib/wallet";
import { moveResponse, readBody } from "@/lib/wallet-route";

export const maxDuration = 60;

/** The saver sends QOR to another address: `{ to, amountQor }`. */
export async function POST(request: Request) {
  const { to, amountQor } = await readBody(request);
  return moveResponse("wallet/send", () => sendQor({ to, amountQor }));
}
