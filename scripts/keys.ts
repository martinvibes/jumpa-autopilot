import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deriveNativeAccount, deriveUnifiedAccount } from "@qorechain/sdk";
import {
  english,
  generateMnemonic,
  generatePrivateKey,
  privateKeyToAccount,
} from "viem/accounts";

// Creates fresh testnet keys in .env.local (gitignored) and prints the public addresses only.
const envPath = join(import.meta.dirname, "..", ".env.local");
const env = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
const has = (name: string) => new RegExp(`^${name}=.+`, "m").test(env);

const additions: string[] = [];
if (!has("OWNER_MNEMONIC"))
  additions.push(`OWNER_MNEMONIC="${generateMnemonic(english)}"`);
if (!has("RELAYER_MNEMONIC"))
  additions.push(`RELAYER_MNEMONIC="${generateMnemonic(english)}"`);
if (!has("AGENT_PRIVATE_KEY"))
  additions.push(`AGENT_PRIVATE_KEY=${generatePrivateKey()}`);
// Testnet stand-in addresses for payees added without one.
if (!has("DEMO_BILLERS_MNEMONIC"))
  additions.push(`DEMO_BILLERS_MNEMONIC="${generateMnemonic(english)}"`);

if (additions.length) {
  const prefix = env && !env.endsWith("\n") ? "\n" : "";
  writeFileSync(envPath, `${env}${prefix}${additions.join("\n")}\n`, {
    mode: 0o600,
  });
}

const all = readFileSync(envPath, "utf8");
const read = (name: string) =>
  all.match(new RegExp(`^${name}="?([^"\\n]+)"?`, "m"))?.[1] ?? "";

const owner = await deriveUnifiedAccount(read("OWNER_MNEMONIC"));
const relayer = await deriveNativeAccount(read("RELAYER_MNEMONIC"));
const agent = privateKeyToAccount(read("AGENT_PRIVATE_KEY") as `0x${string}`);

console.log(
  additions.length
    ? `Wrote ${additions.length} new key(s) to .env.local`
    : "Keys already in .env.local",
);
console.log(`saver   ${owner.cosmos}  ${owner.evm}`);
console.log(`relayer ${relayer.address}   <- claim the faucet to this one`);
console.log(`agent   ${agent.address} (holds no funds)`);
