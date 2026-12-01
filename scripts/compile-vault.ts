import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
// @ts-expect-error solc ships no types
import solc from "solc";

// Compiles the vault once so the app ships the artifact and never needs solc at runtime.
const root = join(import.meta.dirname, "..");
const source = readFileSync(
  join(root, "contracts/JumpaSavingsVault.sol"),
  "utf8",
);

const input = {
  language: "Solidity",
  sources: { "JumpaSavingsVault.sol": { content: source } },
  settings: {
    evmVersion: "paris",
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = (output.errors ?? []).filter(
  (e: { severity: string }) => e.severity === "error",
);
if (errors.length) {
  console.error(errors);
  process.exit(1);
}

const contract = output.contracts["JumpaSavingsVault.sol"].JumpaSavingsVault;
writeFileSync(
  join(root, "contracts/jumpa-savings-vault.json"),
  `${JSON.stringify(
    {
      contractName: "JumpaSavingsVault",
      compiler: solc.version(),
      abi: contract.abi,
      bytecode: `0x${contract.evm.bytecode.object}`,
    },
    null,
    2,
  )}\n`,
);
console.log("Compiled JumpaSavingsVault with solc", solc.version());
