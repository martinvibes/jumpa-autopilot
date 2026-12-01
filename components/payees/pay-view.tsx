"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AmountScreen } from "@/components/transfer/amount-screen";
import { DetailList, DetailRow } from "@/components/transfer/detail-list";
import { PairPill } from "@/components/transfer/pair-pill";
import { QorMark } from "@/components/transfer/qor-mark";
import { RecipientTag } from "@/components/transfer/recipient-tag";
import { ReviewSheet } from "@/components/transfer/review-sheet";
import { TransferSuccess } from "@/components/transfer/transfer-success";
import { ResultSheet } from "@/components/ui/result-sheet";
import { TxHash } from "@/components/wallet/tx-hash";
import { type MoveOutcome, useMove } from "@/components/wallet/use-move";
import type { PayeeView } from "@/lib/chat";
import { displayQor, shorten } from "@/lib/format";

const CHECKED_BY = "AutoPay + your spending rule";

/** Pay an approved payee now: amount, review, receipt. The agent signs; AutoPay and the chain check it. */
export function PayView({
  payee,
  walletQor,
  capQor,
}: {
  payee: Pick<PayeeView, "id" | "name" | "wallet" | "maxQor">;
  walletQor: string | null;
  /** The signed per-payment cap; absent while the agent is off. */
  capQor?: string;
}) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [reviewing, setReviewing] = useState(false);
  // A refusal comes back as an outcome; closing its sheet returns to the amount.
  const [dismissed, setDismissed] = useState<MoveOutcome>();
  const move = useMove("/api/payees/pay");

  const tag = `AutoPay payee #${payee.id}`;
  const paid = `${displayQor(amount, 6)} QOR`;

  // The tightest of the wallet, the payee's own max and the signed cap sets MAX and its message.
  const limits = [
    {
      qor: walletQor ?? "0",
      why: `Insufficient balance. You have ${displayQor(walletQor, 6)} QOR in your wallet.`,
    },
    {
      qor: payee.maxQor,
      why: `AutoPay pays ${payee.name} up to ${payee.maxQor} QOR at a time. Change the payee's limit to pay more.`,
    },
    ...(capQor
      ? [
          {
            qor: capQor,
            why: `Your signed rule caps each payment at ${capQor} QOR.`,
          },
        ]
      : []),
  ];
  const tightest = limits.reduce((low, next) =>
    Number(next.qor) < Number(low.qor) ? next : low,
  );

  const confirm = async () => {
    await move.run({ payeeId: String(payee.id), amountQor: amount });
    setReviewing(false);
  };

  const outcome = move.outcome;
  if (outcome?.result.ok) {
    const { result } = outcome;
    return (
      <TransferSuccess
        back="/bills"
        amount={paid}
        explorer={result.explorer}
        note={
          <span>
            AutoPay paid <b className="font-bold">{payee.name}</b>
          </span>
        }
        details={
          <DetailList>
            <DetailRow label="To" value={payee.name} />
            <DetailRow label="Address" value={shorten(payee.wallet, 12, 8)} />
            <DetailRow label="Checked by" value={CHECKED_BY} />
            <DetailRow label="Network fee" value="Paid by the relayer" />
            {result.txHash ? (
              <DetailRow
                label="Transaction"
                value={<TxHash hash={result.txHash} />}
                rule={false}
              />
            ) : null}
          </DetailList>
        }
        ctaLabel="Back to Bills"
        ctaHref="/bills"
      />
    );
  }

  const refused = outcome && outcome !== dismissed ? outcome.result : null;

  return (
    <>
      <AmountScreen
        lead="Pay"
        recipient={<RecipientTag primary={payee.name} secondary={tag} />}
        onClose={() => router.replace("/bills")}
        closeLabel="Cancel payment"
        amount={amount}
        balanceLabel={`QOR Balance: ${displayQor(walletQor, 6)}`}
        maxQor={tightest.qor}
        lowBalanceError={tightest.why}
        note={`Up to ${tightest.qor} QOR`}
        caption="Your agent signs this payment. AutoPay and your rule on chain check it before anything moves."
        onAmountChange={setAmount}
        onReview={() => setReviewing(true)}
      />

      {reviewing ? (
        <ReviewSheet
          summary={
            <div className="flex items-center justify-between gap-3">
              <PairPill left="Paying" right="QOR" media={<QorMark />} />
              <span className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 text-sm leading-4 font-medium text-jumpa-black">
                  To
                </span>
                <RecipientTag
                  primary={payee.name}
                  secondary={tag}
                  align="right"
                />
              </span>
            </div>
          }
          headline={paid}
          headlineNote="The relayer pays the network fee"
          busy={move.busy}
          busyLabel="Your agent is signing…"
          confirmLabel="Confirm and pay"
          onConfirm={confirm}
          onClose={() => setReviewing(false)}
        >
          <DetailList>
            <DetailRow label="To" value={payee.name} />
            <DetailRow label="Address" value={shorten(payee.wallet, 12, 8)} />
            <DetailRow label="Checked by" value={CHECKED_BY} />
            <DetailRow
              label="Network fee"
              value="Paid by the relayer"
              rule={false}
            />
          </DetailList>
        </ReviewSheet>
      ) : null}

      {refused ? (
        <ResultSheet
          title="Payment refused"
          message={refused.reason ?? "The chain refused this payment."}
          retryLabel="Change the amount"
          onRetry={() => setDismissed(outcome)}
          onClose={() => setDismissed(outcome)}
        />
      ) : null}

      {move.failure ? (
        <ResultSheet
          title="Payment didn't go through"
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
