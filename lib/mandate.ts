import { type MessageSignature, signMessage } from "@qorechain/qoresign";
import { verifyMessageWithChain } from "@qorechain/qoresign/network";
import { hexToBytes, sha256, stringToBytes } from "viem";
import type { RuleProposal } from "@/lib/chat";
import { ownerAccount } from "@/lib/qorechain/keys";
import { CHAIN_ID, REST } from "@/lib/qorechain/network";

export interface MandateFields extends RuleProposal {
  account: string;
  agent: string;
  vault: string;
  autopay?: string;
  expiryUnix: number;
}

const HEADER = "Jumpa Autopilot mandate v1";

/** The plain-text instruction the saver signs. Every limit the chain enforces is spelled out. */
export function mandateText(m: MandateFields): string {
  return [
    HEADER,
    `chain: ${CHAIN_ID}`,
    `account: ${m.account}`,
    `agent: ${m.agent}`,
    `vault: ${m.vault}`,
    ...(m.autopay
      ? [
          `autopay: ${m.autopay}`,
          "allowed calls: deposit() on vault, pay(uint256) on autopay",
        ]
      : ["allowed call: deposit()"]),
    `each save: ${m.saveQor} QOR`,
    `max per save: ${m.perSaveCapQor} QOR`,
    `max per day: ${m.dailyCapQor} QOR`,
    `days: ${m.days}`,
    `expires: ${m.expiryUnix}`,
    `issued: ${new Date().toISOString()}`,
  ].join("\n");
}

export const mandateHash = (text: string) => sha256(stringToBytes(text));

/** Saver side: sign with the wallet's secp256k1 key and its ML-DSA-87 key together. */
export async function signAsSaver(text: string): Promise<MessageSignature> {
  const owner = await ownerAccount();
  return signMessage({
    chainId: CHAIN_ID,
    signer: owner.cosmos,
    data: text,
    classicalKey: {
      type: "eth_secp256k1",
      privateKey: hexToBytes(owner.privateKey as `0x${string}`),
      publicKey: hexToBytes(owner.publicKey as `0x${string}`),
    },
    pqKey: { secretKey: owner.pqc.secretKey },
  });
}

export const signMandate = signAsSaver;

/**
 * Agent side: accept a saver instruction only if it carries the expected header,
 * names the signer, and both signatures verify with the ML-DSA-87 one under the
 * key the saver registered on chain.
 */
export async function verifySaverSigned(
  header: string,
  text: string,
  signature: MessageSignature,
  signer: string,
) {
  if (!text.startsWith(`${header}\n`))
    throw new Error(`Not a "${header}" instruction`);
  if (!text.includes(`\naccount: ${signer}\n`))
    throw new Error("Instruction names another account");
  const { possessionProven } = await verifyMessageWithChain({
    rest: REST,
    chainId: CHAIN_ID,
    signer,
    data: text,
    signature,
    requirePq: true,
  });
  return { possessionProven };
}

export const verifyMandate = (
  text: string,
  signature: MessageSignature,
  signer: string,
) => verifySaverSigned(HEADER, text, signature, signer);
