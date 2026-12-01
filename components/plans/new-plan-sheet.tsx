"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { FactRow } from "@/components/ui/fact-row";
import { CheckIcon } from "@/components/ui/icons/check";
import { SettingRule } from "@/components/ui/setting-section";
import { SheetPortal } from "@/components/ui/sheet-portal";
import type { PlanView } from "@/lib/chat";
import { cn } from "@/lib/cn";
import { shorten } from "@/lib/format";
import { chatWith } from "@/lib/routes";
import { cadence, FREQUENCIES } from "./plan-meta";

export const INPUT =
  "min-w-0 flex-1 bg-transparent text-sm leading-4 font-medium text-jumpa-primary-950 outline-none placeholder:text-jumpa-neutral-425";

/** Digits and one point, six places at most: QOR's own precision. */
export const sanitiseQor = (raw: string) => {
  const [whole, ...rest] = raw.replace(/[^\d.]/g, "").split(".");
  return rest.length ? `${whole}.${rest.join("").slice(0, 6)}` : whole;
};

/** Label over a bordered field, with a hint or the error under it. */
export function Field({
  label,
  hint,
  invalid,
  children,
}: {
  label: string;
  hint?: ReactNode;
  invalid?: boolean;
  children: ReactNode;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is passed in as children
    <label className="flex flex-col gap-2.5">
      <span className="text-sm leading-4 font-medium text-jumpa-black">
        {label}
      </span>
      <span
        className={cn(
          "flex h-11.5 items-center gap-2 rounded-surface border bg-jumpa-white px-3",
          invalid ? "border-jumpa-danger" : "border-jumpa-grey-100",
        )}
      >
        {children}
      </span>
      {hint ? (
        <span className="text-caption leading-3.5 text-jumpa-neutral-500">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

export const Unit = ({ children = "QOR" }: { children?: string }) => (
  <span className="shrink-0 text-xs leading-4 font-semibold text-jumpa-primary-600">
    {children}
  </span>
);

/** Name, amount, how often and an optional goal; one hybrid signature starts it. */
export function NewPlanSheet({
  capQor,
  onClose,
  onCreated,
}: {
  /** The signed per-save cap; absent while no rule is linked. */
  capQor?: string;
  onClose: () => void;
  onCreated: (plan: PlanView) => void;
}) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [everySeconds, setEverySeconds] = useState<number>(86_400);
  const [goal, setGoal] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<PlanView | null>(null);

  // The sheet stays up while the signature is in flight.
  const close = useCallback(() => {
    if (!busy) onClose();
  }, [busy, onClose]);

  const overCap =
    capQor !== undefined && amount !== "" && Number(amount) > Number(capQor);
  const ready =
    name.trim() !== "" &&
    Number(amount) > 0 &&
    !overCap &&
    capQor !== undefined;
  const saves =
    Number(goal) > 0 && Number(amount) > 0
      ? Math.ceil(Number(goal) / Number(amount))
      : null;
  const frequency = FREQUENCIES.find((f) => f.seconds === everySeconds);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          amountQor: amount,
          everySeconds,
          goalQor: goal || undefined,
        }),
      });
      const data = (await res.json()) as { plan?: PlanView; error?: string };
      if (!res.ok || !data.plan)
        throw new Error(data.error ?? "Could not start");
      setDone(data.plan);
      onCreated(data.plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start");
    } finally {
      setBusy(false);
    }
  };

  const chatPrompt = `Start a savings plan called "${name.trim() || "Holiday"}": save ${
    amount || "0.5"
  } QOR ${frequency?.label.toLowerCase() ?? "daily"}${goal ? ` until I have ${goal} QOR` : ""}`;

  if (done) {
    return (
      <SheetPortal onClose={onClose}>
        <div className="flex flex-col gap-5 pt-2">
          <span className="mx-auto flex size-14 animate-pop-in items-center justify-center rounded-full bg-jumpa-alt-400 text-jumpa-primary-950">
            <CheckIcon className="size-7" />
          </span>
          <div className="flex flex-col gap-2 text-center">
            <h2 className="text-lg leading-6 font-semibold text-jumpa-black">
              {done.name} is running
            </h2>
            <p className="text-sm leading-5 text-jumpa-neutral-500">
              The first save goes out within a minute. The chain checks every
              one against your rule, so a save over your caps is refused.
            </p>
          </div>
          <div className="flex flex-col gap-4 rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-5 py-5">
            <FactRow label="Saves" value={cadence(done)} />
            <SettingRule />
            <FactRow
              label="Goal"
              value={done.goalQor ? `${done.goalQor} QOR` : "No end date"}
            />
            <SettingRule />
            <FactRow
              label="Signed with"
              value="secp256k1 + ML-DSA-87"
              note="Your hybrid post-quantum key"
            />
            <SettingRule />
            <FactRow
              label="Instruction"
              value={shorten(done.instructionHash, 8, 6)}
              note="sha256 of the signed plan"
              action={
                <CopyButton
                  value={done.instructionHash}
                  label="Copy"
                  name="Copy instruction hash"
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
          if (ready && !busy) start();
        }}
      >
        <div className="flex flex-col gap-1.5 text-center">
          <h2 className="text-lg leading-6 font-semibold text-jumpa-black">
            New savings plan
          </h2>
          <p className="text-sm leading-5 text-jumpa-neutral-500">
            The agent saves on its own. Your rule on chain still checks every
            save.
          </p>
        </div>

        {capQor === undefined ? (
          <p className="rounded-surface bg-jumpa-primary-50 px-4 py-3 text-xs leading-4.5 text-jumpa-primary-950">
            Link the agent with a signed rule first.{" "}
            <Link
              href={chatWith("Save 0.5 QOR at a time for me")}
              className="font-semibold text-jumpa-primary-600"
            >
              Set one up in chat
            </Link>
          </p>
        ) : null}

        <Field label="Name">
          <input
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, 40))}
            placeholder="Rent, Holiday, New phone"
            autoComplete="off"
            enterKeyHint="next"
            className={INPUT}
          />
        </Field>

        <Field
          label="Amount per save"
          invalid={overCap}
          hint={
            capQor === undefined
              ? undefined
              : overCap
                ? `Over your ${capQor} QOR per-save cap: the chain would refuse it`
                : `Up to ${capQor} QOR, your signed per-save cap`
          }
        >
          <input
            value={amount}
            onChange={(event) => setAmount(sanitiseQor(event.target.value))}
            inputMode="decimal"
            placeholder="0.5"
            autoComplete="off"
            aria-invalid={overCap || undefined}
            className={INPUT}
          />
          <Unit />
        </Field>

        <fieldset className="flex min-w-0 flex-col gap-2.5">
          <legend className="mb-2.5 flex text-sm leading-4 font-medium text-jumpa-black">
            How often
          </legend>
          <div className="grid grid-cols-4 gap-2">
            {FREQUENCIES.map((option) => {
              const on = option.seconds === everySeconds;
              return (
                <button
                  key={option.seconds}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setEverySeconds(option.seconds)}
                  className={cn(
                    "tap flex h-11 items-center justify-center rounded-surface px-1 text-xs leading-4 font-semibold active:scale-95",
                    on
                      ? "bg-jumpa-primary-600 text-jumpa-white"
                      : "bg-jumpa-primary-50 text-jumpa-primary-950 inset-ring-1 inset-ring-jumpa-primary-100",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <Field
          label="Goal (optional)"
          hint={
            saves
              ? `About ${saves} ${saves === 1 ? "save" : "saves"}, then the plan ends`
              : "Leave empty to keep saving until you stop it"
          }
        >
          <input
            value={goal}
            onChange={(event) => setGoal(sanitiseQor(event.target.value))}
            inputMode="decimal"
            placeholder="5"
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

        <div className="flex flex-col gap-3">
          <Button
            type="submit"
            variant={ready ? "brand" : "softBrand"}
            size="sheet"
            disabled={!ready || busy}
          >
            {busy ? "Signing with your key…" : "Sign & start"}
          </Button>
          <Link
            href={chatWith(chatPrompt)}
            className="tap text-center text-xs leading-4 font-semibold text-jumpa-primary-600 active:scale-95"
          >
            Or set it up in chat
          </Link>
        </div>
      </form>
    </SheetPortal>
  );
}
