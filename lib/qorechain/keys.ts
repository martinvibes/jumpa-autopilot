import {
  deriveNativeAccount,
  derivePqcCanonical,
  deriveUnifiedAccount,
  type PqcKeypair,
  type Secp256k1Account,
  type UnifiedAccount,
} from "@qorechain/sdk";
import { type PrivateKeyAccount, privateKeyToAccount } from "viem/accounts";

// Testnet-only keys, read from .env.local. Never import this from a client component.
function need(name: string): string {
  const value = process.env[name];
  if (!value)
    throw new Error(
      `${name} is missing from .env.local (run npm run chain:keys)`,
    );
  return value;
}

let owner: Promise<UnifiedAccount> | undefined;
let relayer:
  | Promise<{ account: Secp256k1Account; pqcKeypair: PqcKeypair }>
  | undefined;

/** The saver's wallet: Jumpa's EVM derivation path (m/44'/60'/0'/0/0) plus its ML-DSA-87 key. */
export function ownerAccount(): Promise<UnifiedAccount> {
  owner ??= deriveUnifiedAccount(need("OWNER_MNEMONIC"));
  return owner;
}

/** The agent's own secp256k1 key. It never holds funds; it can only act inside the linked rules. */
export function agentKey(): PrivateKeyAccount {
  return privateKeyToAccount(agentPrivateKey());
}

export function agentPrivateKey(): `0x${string}` {
  return need("AGENT_PRIVATE_KEY") as `0x${string}`;
}

/** The relayer submits the agent's signed requests and pays their fees. */
export function relayerAccount() {
  relayer ??= (async () => {
    const mnemonic = need("RELAYER_MNEMONIC");
    const account = await deriveNativeAccount(mnemonic);
    return {
      account,
      pqcKeypair: derivePqcCanonical(account.address, mnemonic),
    };
  })();
  return relayer;
}
