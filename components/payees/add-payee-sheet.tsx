"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { FactRow } from "@/components/ui/fact-row";
import { Field, INPUT, sanitiseQor, Unit } from "@/components/ui/form-field";
import { CheckIcon } from "@/components/ui/icons/check";
import { SettingRule } from "@/components/ui/setting-section";
import { SheetPortal } from "@/components/ui/sheet-portal";
import type { PayeeCategory, PayeeView } from "@/lib/chat";
import { shorten } from "@/lib/format";
import { CategoryChips } from "./category-chips";

/** Category, name, address and a per-payment max; one owner signature approves it in AutoPay. */
export function AddPayeeSheet({
  onClose,
  onAdded,
}: {
  onClose: () => void;
  onAdded: (payee: PayeeView) => void;
}) {
  const [category, setCategory] = useState<PayeeCategory>("electricity");
  const [name, setName] = useState("");
  const [wallet, setWallet] = useState("");
  const [max, setMax] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<PayeeView | null>(null);

  // The sheet stays up while the signature is in flight.
  const close = useCallback(() => {
    if (!busy) onClose();
  }, [busy, onClose]);

  const badAddress = wallet !== "" && !/^0x[0-9a-fA-F]{40}$/.test(wallet);
  const ready = name.trim() !== "" && Number(max) > 0 && !badAddress;

  const add = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/payees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, category, wallet, maxQor: max }),
      });
      const data = (await res.json()) as { payee?: PayeeView; error?: string };
      if (!res.ok || !data.payee)
        throw new Error(data.error ?? "Could not add the payee");
      setDone(data.payee);
      onAdded(data.payee);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add the payee");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <SheetPortal onClose={onClose}>
        <div className="flex flex-col gap-5 pt-2">
          <span className="mx-auto flex size-14 animate-pop-in items-center justify-center rounded-full bg-jumpa-alt-400 text-jumpa-primary-950">
            <CheckIcon className="size-7" />
          </span>
          <div className="flex flex-col gap-2 text-center">
            <h2 className="text-lg leading-6 font-semibold text-jumpa-black">
              {done.name} is approved
            </h2>
            <p className="text-sm leading-5 text-jumpa-neutral-500">
              The agent can now pay up to {done.maxQor} QOR to this payee at a
              time. AutoPay refuses anything larger, and every payee you
              haven&apos;t approved.
            </p>
          </div>
          <div className="flex flex-col gap-4 rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-5 py-5">
            <FactRow label="Payee id" value={`#${done.id}`} note="In AutoPay" />
            <SettingRule />
            <FactRow
              label="Address"
              value={shorten(done.wallet, 8, 6)}
              note={done.demo ? "Testnet stand-in" : undefined}
            />
            <SettingRule />
            <FactRow
              label="Signed with"
              value="secp256k1 + ML-DSA-87"
              note="A hybrid-signed window, open to AutoPay only"
            />
            <SettingRule />
            <FactRow
              label="Transaction"
              value={shorten(done.addTx, 8, 6)}
              action={
                <CopyButton
                  value={done.addTx}
                  label="Copy"
                  name="Copy transaction hash"
                  variant="chip"
                />
              }
            />
          </div>
          <Button variant="brand" size="sheet" onClick={onClose}>
            Done
          </Button>
        </div>
      </SheetPortal>
    );
  }

  return (
    <SheetPortal onClose={close}>
      <form
        className="flex flex-col gap-5 pt-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (ready && !busy) add();
        }}
      >
        <div className="flex flex-col gap-1.5 text-center">
          <h2 className="text-lg leading-6 font-semibold text-jumpa-black">
            Add a payee
          </h2>
          <p className="text-sm leading-5 text-jumpa-neutral-500">
            The agent can only pay payees you approve, and never more than the
            max you set here.
          </p>
        </div>

        <CategoryChips value={category} onChange={setCategory} />

        <Field label="Name">
          <input
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, 40))}
            placeholder="Electricity bill, Landlord, Mum"
            autoComplete="off"
            enterKeyHint="next"
            className={INPUT}
          />
        </Field>

        <Field
          label="QoreChain address (optional)"
          invalid={badAddress}
          hint={
            badAddress
              ? "An EVM address: 0x and 40 hex characters"
              : "Leave empty to use a testnet stand-in biller"
          }
        >
          <input
            value={wallet}
            onChange={(event) => setWallet(event.target.value.trim())}
            placeholder="0x…"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={badAddress || undefined}
            className={INPUT}
          />
        </Field>

        <Field
          label="Most per payment"
          hint="AutoPay refuses any single payment above this"
        >
          <input
            value={max}
            onChange={(event) => setMax(sanitiseQor(event.target.value))}
            inputMode="decimal"
            placeholder="1"
            autoComplete="off"
            className={INPUT}
          />
          <Unit />
        </Field>

        {error ? (
          <p
            role="alert"
            className="text-center text-xs leading-4 text-jumpa-danger"
          >
            {error}
          </p>
        ) : null}

        <Button
          type="submit"
          variant={ready ? "brand" : "softBrand"}
          size="sheet"
          disabled={!ready || busy}
        >
          {busy ? "Signing with your key…" : "Sign & add"}
        </Button>
      </form>
    </SheetPortal>
  );
}
