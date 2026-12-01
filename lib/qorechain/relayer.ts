import {
  directSignerFromPrivateKey,
  ensurePqcRegistered,
  type TxClient,
} from "@qorechain/sdk";
import { relayerAccount } from "./keys";
import { qoreClient, REST } from "./network";

let connection: Promise<{ address: string; tx: TxClient }> | undefined;

/** A hybrid-signing client for the relayer, registering its ML-DSA-87 key on first use. */
export function relayer() {
  connection ??= (async () => {
    const { account, pqcKeypair } = await relayerAccount();
    const client = qoreClient();
    const signer = await directSignerFromPrivateKey(account.privateKey, "qor");
    const classical = await client.connectTx(signer);
    try {
      await ensurePqcRegistered(classical, { pqcKeypair, rest: REST });
    } finally {
      classical.disconnect();
    }
    return {
      address: account.address,
      tx: await client.connectTx(signer, { pqcKeypair }),
    };
  })();
  connection.catch(() => {
    connection = undefined;
  });
  return connection;
}
