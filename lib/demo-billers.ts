import { type Hex, isAddressEqual } from "viem";
import { mnemonicToAccount } from "viem/accounts";

// MOCK: testnet stand-ins for real billers. Each address comes from DEMO_BILLERS_MNEMONIC in
// .env.local, so QOR paid to them stays recoverable. Replace with a biller's real address.
const COUNT = 8;

function addresses(): Hex[] {
  const mnemonic = process.env.DEMO_BILLERS_MNEMONIC;
  if (!mnemonic) return [];
  return Array.from(
    { length: COUNT },
    (_, addressIndex) => mnemonicToAccount(mnemonic, { addressIndex }).address,
  );
}

/** The first stand-in address no payee uses yet; null when the key is missing or all are taken. */
export function nextDemoBiller(taken: string[]): Hex | null {
  return (
    addresses().find(
      (address) =>
        !taken.some(
          (t) =>
            /^0x[0-9a-f]{40}$/i.test(t) && isAddressEqual(t as Hex, address),
        ),
    ) ?? null
  );
}

export const isDemoBiller = (wallet: string) =>
  /^0x[0-9a-f]{40}$/i.test(wallet) &&
  addresses().some((address) => isAddressEqual(address, wallet as Hex));
