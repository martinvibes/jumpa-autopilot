"use client";

import { useState } from "react";
import { AmountScreen } from "@/components/transfer/amount-screen";
import { DetailList, DetailRow } from "@/components/transfer/detail-list";
import { PairPill } from "@/components/transfer/pair-pill";
import { QorMark } from "@/components/transfer/qor-mark";
import { RecipientTag } from "@/components/transfer/recipient-tag";
import { ReviewSheet } from "@/components/transfer/review-sheet";
import { TransferHeader } from "@/components/transfer/transfer-header";
import { TransferSuccess } from "@/components/transfer/transfer-success";
import { ResultSheet } from "@/components/ui/result-sheet";
import {
  type AddressForm,
  AddressFormView,
} from "@/components/wallet/address-form";
import { TxHash } from "@/components/wallet/tx-hash";
import { useMove } from "@/components/wallet/use-move";
import { displayQor, shorten } from "@/lib/format";
import { addressKind } from "@/lib/transfer";
import type { RecentContact } from "@/lib/wallet";

type Stage = "form" | "amount";

const SIGNED_WITH = "ML-DSA-87 + secp256k1";

/** A QoreChain send, end to end: address, amount, review, receipt. No PIN: the wallet's keys sign. */
export function SendView({
  ownAddress,
  walletQor,
  maxSendQor,
  feeQor,
  recents,
}: {
  ownAddress: string;
  walletQor: string | null;
  maxSendQor: string;
  feeQor: string;
  recents: RecentContact[];
}) {
  const [stage, setStage] = useState<Stage>("form");
  const [reviewing, setReviewing] = useState(false);
  const [form, setForm] = useState<AddressForm>({ address: "", pasted: false });
  const [amount, setAmount] = useState("");
  const move = useMove("/api/wallet/send");

  const to = form.address.trim();
  const network =
    addressKind(to) === "evm" ? "QoreChain EVM testnet" : "QoreChain testnet";
  const short = shorten(to, 10, 6);
  const sent = `${displayQor(amount, 6)} QOR`;

  // Success swaps in the receipt; a failure trades the review for the result sheet.
  const confirm = async () => {
    await move.run({ to, amountQor: amount });
    setReviewing(false);
  };

  if (move.outcome) {
    const { result, feeQor: paid } = move.outcome;
    return (
      <TransferSuccess
        amount={sent}
        explorer={result.explorer}
        note={
          <span>
            Your QOR is on its way to <b className="font-bold">{short}</b>
          </span>
        }
        details={
          <DetailList>
            <DetailRow
              label="To"
              value={shorten(result.counterparty ?? to, 12, 8)}
            />
            <DetailRow label="Network" value="QoreChain testnet" />
            <DetailRow label="Network fee" value={`${paid} QOR`} />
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

  if (stage === "amount") {
    return (
      <>
        <AmountScreen
          recipient={<RecipientTag primary={short} secondary={network} />}
          onClose={() => setStage("form")}
          amount={amount}
          balanceLabel={`QOR Balance: ${displayQor(walletQor, 6)}`}
          maxQor={maxSendQor}
          lowBalanceError={`Insufficient balance. ${feeQor} QOR stays in your wallet for the network fee, so you can send up to ${maxSendQor} QOR.`}
          note={`Fee ${feeQor} QOR`}
          caption="Always verify the address is correct. Payments to wrong addresses cannot be reversed."
          onAmountChange={setAmount}
          onReview={() => setReviewing(true)}
        />

        {reviewing ? (
          <ReviewSheet
            summary={
              <div className="flex items-center justify-between gap-3">
                <PairPill left="Sending" right="QOR" media={<QorMark />} />
                <span className="flex min-w-0 items-center gap-2">
                  <span className="shrink-0 text-sm leading-4 font-medium text-jumpa-black">
                    To
                  </span>
                  <RecipientTag
                    primary={short}
                    secondary={network}
                    align="right"
                  />
                </span>
              </div>
            }
            headline={sent}
            headlineNote={`${feeQor} QOR network fee comes out of your wallet on top`}
            busy={move.busy}
            busyLabel="Signing and sending…"
            confirmLabel="Confirm and send"
            onConfirm={confirm}
            onClose={() => setReviewing(false)}
          >
            <DetailList>
              <DetailRow label="To" value={shorten(to, 12, 8)} />
              <DetailRow label="Network" value="QoreChain testnet" />
              <DetailRow label="Network fee" value={`${feeQor} QOR`} />
              <DetailRow label="Signed with" value={SIGNED_WITH} rule={false} />
            </DetailList>
          </ReviewSheet>
        ) : null}

        {move.failure ? (
          <ResultSheet
            title="Send didn't go through"
            message={move.failure}
            onRetry={() => {
              move.clearFailure();
              setReviewing(true);
            }}
            onClose={() => {
              move.clearFailure();
              setReviewing(false);
            }}
          />
        ) : null}
      </>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col px-4.5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
      <TransferHeader back="/home" title="Wallet address" />
      <AddressFormView
        form={form}
        ownAddress={ownAddress}
        recents={recents}
        onChange={setForm}
        onProceed={() => setStage("amount")}
      />
    </div>
  );
}
