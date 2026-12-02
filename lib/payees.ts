import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { getAddress, type Hex, isAddress, isAddressEqual } from "viem";
import {
  PAYEE_CATEGORIES,
  type PayeeCategory,
  type PayeeProposal,
  type PayeeView,
} from "@/lib/chat";
import { isDemoBiller, nextDemoBiller } from "@/lib/demo-billers";
import { cleanName } from "@/lib/format";
import { assertOwnerActionsOpen } from "@/lib/public-demo";
import {
  ownerAddPayee,
  ownerSetPayee,
  readChainPayees,
} from "@/lib/qorechain/autopay";
import { ownerAccount } from "@/lib/qorechain/keys";
import { formatQor, parseQor } from "@/lib/qorechain/network";
import { logEvent, readState } from "@/lib/state";

// Approved payees: the AutoPay contract holds address, max and status; this file keeps the names.

const DIR = join(process.cwd(), ".data");
const FILE = join(DIR, "payees.json");

/** Local half of a payee; the chain's half is read fresh on every view. */
export interface PayeeRecord {
  id: number;
  name: string;
  category: PayeeCategory;
  wallet: Hex;
  /** Last max the saver signed, shown if the chain can't be read. */
  maxQor: string;
  addedAt: string;
  addTx: string;
  removedAt?: string;
}

const isMissing = (err: unknown) =>
  (err as NodeJS.ErrnoException)?.code === "ENOENT";

async function readRecords(): Promise<PayeeRecord[]> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as PayeeRecord[];
  } catch (err) {
    if (isMissing(err)) return [];
    throw err;
  }
}

async function writeRecords(records: PayeeRecord[]) {
  await mkdir(DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(records, null, 2)}\n`);
  await rename(tmp, FILE);
}

const queue = globalThis as typeof globalThis & {
  __autopilotPayees?: Promise<unknown>;
};

/** One owner tx at a time: each opens its own EVM window. */
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = (queue.__autopilotPayees ?? Promise.resolve()).then(task, task);
  queue.__autopilotPayees = run.catch(() => undefined);
  return run;
}

async function autopayAddress(): Promise<Hex> {
  const { autopay } = await readState();
  if (!autopay)
    throw new Error("No AutoPay contract yet. Run npm run chain:setup first.");
  return autopay;
}

/** Every payee the saver has not removed, with address, max and status as the chain has them. */
export async function listPayees(): Promise<PayeeView[]> {
  const [records, { autopay }] = await Promise.all([
    readRecords(),
    readState(),
  ]);
  const live = records.filter((r) => !r.removedAt);
  if (!live.length || !autopay) return [];
  const chain = await readChainPayees(autopay).catch(() => null);
  return live.map((r) => {
    const onChain = chain?.find((c) => c.id === r.id);
    return {
      id: r.id,
      name: r.name,
      category: r.category,
      wallet: onChain?.wallet ?? r.wallet,
      maxQor: onChain ? formatQor(onChain.maxUqor) : r.maxQor,
      active: onChain?.active ?? true,
      addedAt: r.addedAt,
      addTx: r.addTx,
      demo: isDemoBiller(r.wallet) || undefined,
    };
  });
}

/** Finds a payee by the name the saver used: exact first, then a partial match. */
export function findPayee(
  payees: PayeeView[],
  name: string,
): PayeeView | PayeeView[] {
  const wanted = name.trim().toLowerCase();
  const exact = payees.filter((p) => p.name.toLowerCase() === wanted);
  if (exact.length === 1) return exact[0];
  const partial = payees.filter(
    (p) =>
      p.name.toLowerCase().includes(wanted) ||
      wanted.includes(p.name.toLowerCase()),
  );
  return partial.length === 1 ? partial[0] : partial.length ? partial : payees;
}

/** Checks a draft and fills in a stand-in address when none was given; throws in plain words. */
export async function validatePayee(input: {
  name: string;
  category?: string;
  wallet?: string;
  maxQor: string;
}): Promise<PayeeProposal> {
  const name = cleanName(input.name);
  if (!name) throw new Error("Give the payee a name");
  const category = (PAYEE_CATEGORIES as readonly string[]).includes(
    input.category ?? "",
  )
    ? (input.category as PayeeCategory)
    : "other";
  const max = parseQor(input.maxQor);
  if (max <= 0n) throw new Error("The most per payment must be above zero");

  const records = (await readRecords()).filter((r) => !r.removedAt);
  if (records.some((r) => r.name.toLowerCase() === name.toLowerCase()))
    throw new Error(`You already have a payee called "${name}"`);

  let wallet = input.wallet?.trim() ?? "";
  if (!wallet) {
    const demo = nextDemoBiller(records.map((r) => r.wallet));
    if (!demo) throw new Error("Add the payee's QoreChain EVM address (0x…)");
    wallet = demo;
  }
  if (!isAddress(wallet))
    throw new Error("That isn't a QoreChain EVM address (0x… 40 hex digits)");
  const owner = await ownerAccount();
  if (isAddressEqual(wallet, owner.evm as Hex))
    throw new Error("That's your own wallet; a payee must be someone else");
  const { vault, autopay } = await readState();
  if (
    (vault && isAddressEqual(wallet, vault)) ||
    (autopay && isAddressEqual(wallet, autopay))
  )
    throw new Error("That's one of Autopilot's own contracts, not a payee");

  return {
    name,
    category,
    wallet: getAddress(wallet),
    maxQor: formatQor(max),
    demo: isDemoBiller(wallet) || undefined,
  };
}

/** The saver signs to approve a payee: addPayee on AutoPay, in a window scoped to it. */
export function addPayee(
  input: Parameters<typeof validatePayee>[0],
): Promise<PayeeView> {
  return serial(async () => {
    assertOwnerActionsOpen("Adding a payee");
    const draft = await validatePayee(input);
    const contract = await autopayAddress();
    const res = await ownerAddPayee(
      contract,
      draft.wallet as Hex,
      parseQor(draft.maxQor),
    );
    const record: PayeeRecord = {
      id: res.id,
      name: draft.name,
      category: draft.category,
      wallet: draft.wallet as Hex,
      maxQor: draft.maxQor,
      addedAt: new Date().toISOString(),
      addTx: res.txHash,
    };
    await writeRecords([record, ...(await readRecords())]);
    await logEvent("payee-added", res.txHash);
    return { ...draft, ...record, active: true };
  });
}

/** The saver changes the most one payment may send. */
export function updatePayeeMax(id: number, maxQor: string): Promise<PayeeView> {
  return serial(async () => {
    assertOwnerActionsOpen("Changing a payee");
    const max = parseQor(maxQor);
    if (max <= 0n) throw new Error("The most per payment must be above zero");
    const records = await readRecords();
    const record = records.find((r) => r.id === id && !r.removedAt);
    if (!record) throw new Error("That payee doesn't exist");
    const res = await ownerSetPayee(await autopayAddress(), id, max, true);
    record.maxQor = formatQor(max);
    await writeRecords(records);
    await logEvent("payee-updated", res.txHash);
    return {
      ...record,
      active: true,
      demo: isDemoBiller(record.wallet) || undefined,
    };
  });
}

/** The saver removes a payee: the contract turns it off, so the agent can no longer pay it. */
export function removePayee(id: number): Promise<{ txHash: string }> {
  return serial(async () => {
    assertOwnerActionsOpen("Removing a payee");
    const records = await readRecords();
    const record = records.find((r) => r.id === id && !r.removedAt);
    if (!record) throw new Error("That payee doesn't exist");
    const res = await ownerSetPayee(
      await autopayAddress(),
      id,
      parseQor(record.maxQor),
      false,
    );
    record.removedAt = new Date().toISOString();
    await writeRecords(records);
    await logEvent("payee-removed", res.txHash);
    return { txHash: res.txHash };
  });
}
