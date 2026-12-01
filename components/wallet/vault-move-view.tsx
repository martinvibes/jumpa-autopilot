"use client";

import { useState } from "react";
import { AmountScreen } from "@/components/transfer/amount-screen";
import { DetailList, DetailRow } from "@/components/transfer/detail-list";
import { PairPill } from "@/components/transfer/pair-pill";
import { QorMark } from "@/components/transfer/qor-mark";
import { RecipientTag } from "@/components/transfer/recipient-tag";
import { ReviewSheet } from "@/components/transfer/review-sheet";
import { TransferSuccess } from "@/components/transfer/transfer-success";
import { useGoBack } from "@/components/ui/back-link";
import { ResultSheet } from "@/components/ui/result-sheet";
import { TxHash } from "@/components/wallet/tx-hash";
import { useMove } from "@/components/wallet/use-move";
import { displayQor, shorten } from "@/lib/format";

export type VaultMoveKind = "top-up" | "cash-out";

/** Everything that differs between moving money into the vault and out of it. */
const COPY = {
  "top-up": {
    url: "/api/vault/top-up",
    lead: "To",
    target: "Savings vault",
    from: "Your wallet",
    to: "Savings vault",
    headlineLabel: "VAULT RECEIVES",
    confirm: "Confirm top up",
    busy: "Signing and saving…",
    done: "Savings topped up",
    failed: "Top up didn't go through",
    note: "is now in your vault, next to what Autopilot saved.",
  },
  "cash-out": {
    url: "/api/vault/cash-out",
    lead: "To",
    target: "Your wallet",
    from: "Savings vault",
    to: "Your wallet",
    headlineLabel: "WALLET RECEIVES",
    confirm: "Confirm cash out",
    busy: "Signing and cashing out…",
    done: "Cashed out",
    failed: "Cash out didn't go through",
    note: "is back in your wallet, ready to send or spend.",
  },
} as const;

const SIGNED_WITH = "ML-DSA-87 + secp256k1";

/** Why this screen exists next to Autopilot. */
const DIFFERENCE =
  "Autopilot saves for you within your rule. This is you moving money yourself, signed with your own keys.";

/** Top up or cash out: amount, review, receipt. The window that scopes it is opened for one tx, to the vault only. */
export function VaultMoveView({
  kind,
  vault,
  walletQor,
  savedQor,
  maxQor,
  feeQor,
}: {
  kind: VaultMoveKind;
  vault: string;
  walletQor: string | null;
  savedQor: string | null;
  /** The most this move allows: saved for a cash out, wallet less fees for a top up. */
  maxQor: string;
  /** Upper estimate; the receipt shows what was paid. */
  feeQor: string;
}) {
  const goBack = useGoBack("/home");
  const copy = COPY[kind];
  const [reviewing, setReviewing] = useState(false);
  const [amount, setAmount] = useState("");
  const move = useMove(copy.url);
  const moved = `${displayQor(amount, 6)} QOR`;

  const confirm = async () => {
    await move.run({ amountQor: amount });
    setReviewing(false);
  };

  if (move.outcome) {
    const { result, feeQor: paid } = move.outcome;
    return (
      <TransferSuccess
        amount={moved}
        title={copy.done}
        explorer={result.explorer}
        note={
          <span>
            <b className="font-bold">{moved}</b> {copy.note}
          </span>
        }
        details={
          <DetailList>
            <DetailRow label="From" value={copy.from} />
            <DetailRow label="To" value={copy.to} />
            <DetailRow label="Fees paid" value={`${paid} QOR`} />
            <DetailRow label="Signed with" value={SIGNED_WITH} />
            {result.txHash ? (
              <DetailRow
                label="Transaction"
                value={<TxHash hash={result.txHash} />}
                rule={false}
              />
            ) : null}
          </DetailList>
        }
      />
    );
  }

  const lowBalanceError =
    kind === "top-up"
      ? `Insufficient balance. About ${feeQor} QOR stays in your wallet for fees, so you can top up to ${maxQor} QOR.`
      : `You have ${maxQor} QOR saved.`;

  return (
    <>
      <AmountScreen
        lead={copy.lead}
        recipient={
          <RecipientTag
            primary={copy.target}
            secondary={
              kind === "top-up" ? shorten(vault, 8, 6) : "QoreChain testnet"
            }
          />
        }
        onClose={goBack}
        closeLabel="Cancel"
        amount={amount}
        balanceLabel={
          kind === "top-up"
            ? `Wallet: ${displayQor(walletQor, 6)} QOR`
            : `Saved: ${displayQor(savedQor, 6)} QOR`
        }
        maxQor={maxQor}
        lowBalanceError={lowBalanceError}
        note={`Fees ≈ ${feeQor} QOR`}
        caption={DIFFERENCE}
        onAmountChange={setAmount}
        onReview={() => setReviewing(true)}
      />

      {reviewing ? (
        <ReviewSheet
          title={kind === "top-up" ? "Review top up" : "Review cash out"}
          summary={
            <div className="flex items-center justify-between gap-3">
              <PairPill left={copy.from} right={copy.to} media={<QorMark />} />
            </div>
          }
          headlineLabel={copy.headlineLabel}
          headline={moved}
          headlineNote={DIFFERENCE}
          busy={move.busy}
          busyLabel={copy.busy}
          confirmLabel={copy.confirm}
          onConfirm={confirm}
          onClose={() => setReviewing(false)}
        >
          <DetailList>
            <DetailRow label="Vault" value={shorten(vault, 10, 8)} />
            <DetailRow
              label="Fees"
              value={`≈ ${feeQor} QOR, from your wallet`}
            />
            <DetailRow label="Scope" value="One transaction, this vault only" />
            <DetailRow label="Signed with" value={SIGNED_WITH} rule={false} />
          </DetailList>
        </ReviewSheet>
      ) : null}

      {move.failure ? (
        <ResultSheet
          title={copy.failed}
          message={move.failure}
          onRetry={() => {
            move.clearFailure();
            setReviewing(true);
          }}
          onClose={move.clearFailure}
        />
      ) : null}
    </>
  );
}
