import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
// @ts-expect-error solc ships no types
import solc from "solc";

// Compiles each contract once so the app ships the artifacts and never needs solc at runtime.
const root = join(import.meta.dirname, "..");

const CONTRACTS = [
  { name: "JumpaSavingsVault", artifact: "jumpa-savings-vault.json" },
  { name: "JumpaAutoPay", artifact: "jumpa-auto-pay.json" },
];

for (const { name, artifact } of CONTRACTS) {
  const file = `${name}.sol`;
  const input = {
    language: "Solidity",
    sources: {
      [file]: { content: readFileSync(join(root, "contracts", file), "utf8") },
    },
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

  const contract = output.contracts[file][name];
  writeFileSync(
    join(root, "contracts", artifact),
    `${JSON.stringify(
      {
        contractName: name,
        compiler: solc.version(),
        abi: contract.abi,
        bytecode: `0x${contract.evm.bytecode.object}`,
      },
      null,
      2,
    )}\n`,
  );
  console.log(`Compiled ${name} with solc`, solc.version());
}
