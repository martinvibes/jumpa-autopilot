"use client";

import { type ReactNode, useState } from "react";
import { QorMark } from "@/components/transfer/qor-mark";
import { CanvasError } from "@/components/ui/field-error";
import { CloseIcon } from "@/components/ui/icons/close";
import { NumericKeypad } from "@/components/ui/numeric-keypad";
import { formatAmount, qorNumber, sanitiseAmount } from "@/lib/transfer";

const CHIP =
  "tap flex h-9.5 shrink-0 items-center justify-center rounded-pill bg-jumpa-primary-50 px-4 " +
  "text-xs leading-4 font-medium text-jumpa-primary-950 active:scale-95";

/** Quick-fill amounts, sized for testnet QOR. */
const CHIPS = ["0.1", "0.5", "1"] as const;

/** Jumpa's purple amount canvas with the keypad below it, in QOR. */
export function AmountStep({
  amount,
  balanceLabel,
  maxQor,
  lowBalanceError,
  note,
  caption,
  ctaLabel = "Proceed",
  onAmountChange,
  onReview,
}: {
  amount: string;
  /** What the line under the chips reports, e.g. "Wallet: 29.4 QOR". */
  balanceLabel: string;
  /** The most this move allows after fees; MAX fills it. */
  maxQor: string;
  lowBalanceError: string;
  /** Lime note opposite the balance, such as the fee. */
  note?: string;
  caption?: ReactNode;
  ctaLabel?: string;
  onAmountChange: (next: string) => void;
  onReview: () => void;
}) {
  const [error, setError] = useState<string>();
  const low = qorNumber(amount) > qorNumber(maxQor);

  const change = (next: string) => {
    setError(undefined);
    onAmountChange(next);
  };

  const push = (digit: string) => {
    if (digit === ".") {
      if (amount.includes(".")) return;
      change(amount ? `${amount}.` : "0.");
      return;
    }
    change(sanitiseAmount(amount === "0" ? digit : amount + digit));
  };

  const review = () => {
    if (!qorNumber(amount)) return setError("Enter an amount greater than 0");
    if (low) return setError(lowBalanceError);
    onReview();
  };

  return (
    <div className="flex flex-1 flex-col rounded-t-dock bg-jumpa-primary-575 px-4.5 pt-6 pb-2.5">
      <p className="text-xs leading-2.5 text-jumpa-primary-50">
        {low ? "Low balance" : "Enter amount"}
      </p>

      <div className="mt-3 flex items-center justify-between gap-3">
        {/* The pad is the keyboard here, so the OS one stays down; paste still works. */}
        <input
          value={formatAmount(amount)}
          onChange={(event) => {
            const raw = event.target.value;
            change(raw === "." ? "0." : sanitiseAmount(raw));
          }}
          inputMode="none"
          // biome-ignore lint/a11y/noAutofocus: the screen exists to take this entry
          autoFocus
          placeholder="0.00"
          aria-label="Amount in QOR"
          aria-invalid={low}
          className={`min-w-0 flex-1 bg-transparent text-amount leading-none font-medium caret-jumpa-alt-400 outline-none placeholder:text-jumpa-primary-500 ${
            low ? "text-jumpa-danger-400" : "text-jumpa-white"
          }`}
        />
        {amount ? (
          <button
            type="button"
            onClick={() => change("")}
            aria-label="Clear amount"
            className="tap flex size-6 shrink-0 items-center justify-center rounded-full bg-jumpa-white/25 text-jumpa-white active:scale-90"
          >
            <CloseIcon className="size-2.5" />
          </button>
        ) : null}
      </div>

      <span className="mt-6 -mb-px block h-px w-full bg-jumpa-white/25" />

      <div className="-mx-4.5 mt-4 flex gap-2 overflow-x-auto px-4.5 [scrollbar-width:none]">
        {CHIPS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => change(value)}
            className={CHIP}
          >
            {value} QOR
          </button>
        ))}
        <button type="button" onClick={() => change(maxQor)} className={CHIP}>
          MAX
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2">
          <QorMark />
          <span className="truncate text-xs leading-5 font-bold text-jumpa-secondary-300">
            {balanceLabel}
          </span>
        </p>
        {note ? (
          <span className="shrink-0 text-2xs leading-4 font-bold text-jumpa-alt-400">
            {note}
          </span>
        ) : null}
      </div>

      <div className="mt-auto flex flex-col items-center gap-4 pt-8 pb-6">
        <button
          type="button"
          onClick={review}
          className="tap flex h-14 w-full items-center justify-center rounded-pill bg-jumpa-primary-50 text-base leading-4 font-semibold text-jumpa-primary-500 active:scale-[0.98]"
        >
          {ctaLabel}
        </button>
        <CanvasError>{error}</CanvasError>
        {caption ? (
          <p className="w-62.75 text-center text-2xs leading-3.5 font-medium text-jumpa-primary-50">
            {caption}
          </p>
        ) : null}
      </div>

      <NumericKeypad
        onDigit={push}
        onBackspace={() => change(amount.slice(0, -1))}
        withDecimal
        className="-mx-2 rounded-sheet bg-jumpa-white px-5.75 py-7.5"
      />
    </div>
  );
}
