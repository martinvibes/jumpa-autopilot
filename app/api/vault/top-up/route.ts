import { topUpVault } from "@/lib/wallet";
import { moveResponse, readBody } from "@/lib/wallet-route";

export const maxDuration = 60;

/** The saver moves QOR from the wallet into the vault: `{ amountQor }`. */
export async function POST(request: Request) {
  const { amountQor } = await readBody(request);
  return moveResponse("vault/top-up", () => topUpVault({ amountQor }));
}
