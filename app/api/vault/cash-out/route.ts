import { cashOut } from "@/lib/wallet";
import { moveResponse, readBody } from "@/lib/wallet-route";

export const maxDuration = 60;

/** The saver takes QOR out of the vault back to the wallet: `{ amountQor }`. */
export async function POST(request: Request) {
  const { amountQor } = await readBody(request);
  return moveResponse("vault/cash-out", () => cashOut({ amountQor }));
}
