"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { FactRow } from "@/components/ui/fact-row";
import { Field, INPUT, sanitiseQor, Unit } from "@/components/ui/form-field";
import { LocalTime } from "@/components/ui/local-time";
import { SettingRule } from "@/components/ui/setting-section";
import { SheetPortal } from "@/components/ui/sheet-portal";
import type { PayeeView } from "@/lib/chat";
import { shorten } from "@/lib/format";
import { PayeeAvatar } from "./payee-avatar";
import { PAYEE_CATEGORY } from "./payee-meta";

type Change = "limit" | "remove";

/** One payee up close: its max, address and approval, with Pay now, a new limit or removal. */
export function PayeeDetailSheet({
  payee,
  capQor,
  explorer,
  onClose,
  onChanged,
}: {
  payee: PayeeView;
  /** The signed per-payment cap; absent while the agent is off. */
  capQor?: string;
  /** The payee's address on the explorer. */
  explorer: string;
  onClose: () => void;
  /** After a change lands; `null` once the payee is removed. */
  onChanged: (payee: PayeeView | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [max, setMax] = useState(payee.maxQor);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState<Change | null>(null);
  const [error, setError] = useState<string | null>(null);
  const capped = capQor !== undefined && Number(capQor) < Number(payee.maxQor);

  const close = useCallback(() => {
    if (!busy) onClose();
  }, [busy, onClose]);

  const change = async (action: Change) => {
    setBusy(action);
    setError(null);
    try {
      const res = await fetch(`/api/payees/${payee.id}`, {
        method: action === "remove" ? "DELETE" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: action === "remove" ? undefined : JSON.stringify({ maxQor: max }),
      });
      const data = (await res.json()) as { payee?: PayeeView; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      setEditing(false);
      onChanged(action === "remove" ? null : (data.payee ?? null));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(null);
    }
  };

  return (
    <SheetPortal onClose={close}>
      <div className="flex flex-col gap-5 pt-2">
        <div className="flex items-center gap-3">
          <PayeeAvatar category={payee.category} />
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className="truncate text-lg leading-6 font-semibold text-jumpa-black">
              {payee.name}
            </h2>
            <span className="truncate text-xs leading-4 text-jumpa-neutral-500">
              {PAYEE_CATEGORY[payee.category].label} · AutoPay payee #{payee.id}
            </span>
          </span>
        </div>

        <div className="flex flex-col gap-2.5 rounded-surface bg-jumpa-primary-950 px-5 py-4.5">
          <span className="text-xs leading-4 text-jumpa-primary-100">
            Most per payment
          </span>
          <span className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-figure leading-8 font-semibold text-jumpa-white">
              {payee.maxQor}
            </span>
            <span className="text-sm leading-5 text-jumpa-primary-100">
              QOR
            </span>
          </span>
          <span className="text-caption leading-3.5 font-medium text-jumpa-alt-400">
            {capped
              ? `Your rule caps each payment at ${capQor} QOR, so that wins`
              : "AutoPay refuses any single payment above this"}
          </span>
        </div>

        {payee.demo ? (
          <p className="rounded-surface bg-jumpa-neutral-95 px-4 py-3 text-xs leading-4.5 text-jumpa-neutral-600">
            A testnet stand-in: this address belongs to the demo, so payments
            here stay visible on the explorer.
          </p>
        ) : null}

        <div className="flex flex-col gap-4 rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-5 py-5">
          <FactRow
            label="Address"
            value={shorten(payee.wallet, 8, 6)}
            href={explorer}
            action={
              <CopyButton
                value={payee.wallet}
                label="Copy"
                name="Copy payee address"
                variant="chip"
              />
            }
          />
          <SettingRule />
          <FactRow
            label="Approved"
            value={<LocalTime at={payee.addedAt} />}
            note="By you, in a hybrid-signed window"
          />
          <SettingRule />
          <FactRow
            label="Approval"
            value={shorten(payee.addTx, 8, 6)}
            action={
              <CopyButton
                value={payee.addTx}
                label="Copy"
                name="Copy approval transaction"
                variant="chip"
              />
            }
          />
        </div>

        {editing ? (
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (Number(max) > 0 && !busy) change("limit");
            }}
          >
            <Field
              label="New most per payment"
              hint="One signature updates it in AutoPay"
            >
              <input
                value={max}
                onChange={(event) => setMax(sanitiseQor(event.target.value))}
                inputMode="decimal"
                autoComplete="off"
                // biome-ignore lint/a11y/noAutofocus: the field is what the tap asked for
                autoFocus
                className={INPUT}
              />
              <Unit />
            </Field>
            <Button
              type="submit"
              variant="brand"
              size="sheet"
              disabled={!(Number(max) > 0) || busy !== null}
            >
              {busy === "limit" ? "Signing with your key…" : "Sign new limit"}
            </Button>
          </form>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="text-center text-xs leading-4 text-jumpa-danger"
          >
            {error}
          </p>
        ) : null}

        <div className="flex flex-col gap-2.5">
          {editing ? null : (
            <>
              <Button
                href={`/bills/pay?payee=${payee.id}`}
                variant="brand"
                size="sheet"
              >
                Pay now
              </Button>
              <Button
                variant="outline"
                size="sheet"
                onClick={() => setEditing(true)}
                disabled={busy !== null}
              >
                Change limit
              </Button>
            </>
          )}
          <Button
            variant={confirming ? "danger" : "outline"}
            size="sheet"
            onClick={() =>
              confirming ? change("remove") : setConfirming(true)
            }
            disabled={busy !== null}
          >
            {busy === "remove"
              ? "Removing…"
              : confirming
                ? "Yes, remove this payee"
                : "Remove payee"}
          </Button>
          <p className="text-center text-2xs leading-3.5 text-jumpa-neutral-450">
            Removing turns the payee off in AutoPay, so the agent can never pay
            it again. Payment plans to it stop at their next run.
          </p>
        </div>
      </div>
    </SheetPortal>
  );
}
