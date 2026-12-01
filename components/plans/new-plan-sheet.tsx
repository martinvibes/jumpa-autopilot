"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { PayeeAvatar } from "@/components/payees/payee-avatar";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { FactRow } from "@/components/ui/fact-row";
import { Field, INPUT, sanitiseQor, Unit } from "@/components/ui/form-field";
import { CheckIcon } from "@/components/ui/icons/check";
import { SettingRule } from "@/components/ui/setting-section";
import { SheetPortal } from "@/components/ui/sheet-portal";
import type { PayeeView, PlanKind, PlanView } from "@/lib/chat";
import { cn } from "@/lib/cn";
import { shorten } from "@/lib/format";
import { chatWith } from "@/lib/routes";
import { cadence, FREQUENCIES, PLAN_KIND } from "./plan-meta";

const CHOICE =
  "tap flex h-11 items-center justify-center rounded-surface px-1 text-center text-xs leading-4 font-semibold active:scale-95";
const CHOICE_ON = "bg-jumpa-primary-600 text-jumpa-white";
const CHOICE_OFF =
  "bg-jumpa-primary-50 text-jumpa-primary-950 inset-ring-1 inset-ring-jumpa-primary-100";

const KINDS: { kind: PlanKind; label: string }[] = [
  { kind: "save", label: "Save to my vault" },
  { kind: "pay", label: "Pay a payee" },
];

/** Save or pay, an amount, how often and an optional goal; one hybrid signature starts it. */
export function NewPlanSheet({
  capQor,
  kind: initialKind = "save",
  payees = [],
  onClose,
  onCreated,
}: {
  /** The signed per-save cap; absent while no rule is linked. */
  capQor?: string;
  /** Which choice the sheet opens on. */
  kind?: PlanKind;
  /** Approved, active payees a payment plan can pay. */
  payees?: PayeeView[];
  onClose: () => void;
  onCreated: (plan: PlanView) => void;
}) {
  const [kind, setKind] = useState<PlanKind>(initialKind);
  const [payeeId, setPayeeId] = useState<number | undefined>(payees[0]?.id);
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

  const paying = kind === "pay";
  const payee = paying
    ? payees.find((candidate) => candidate.id === payeeId)
    : undefined;
  // A payment must clear both the signed per-tx cap and the payee's own max.
  const payeeTighter =
    payee !== undefined &&
    (capQor === undefined || Number(payee.maxQor) < Number(capQor));
  const limitQor = payeeTighter ? payee.maxQor : capQor;
  const limitNote = payeeTighter
    ? `${payee.name}'s max in AutoPay`
    : paying
      ? "your signed per-payment cap"
      : "your signed per-save cap";
  const overCap =
    limitQor !== undefined &&
    amount !== "" &&
    Number(amount) > Number(limitQor);
  const planName = name.trim() || (payee?.name ?? "");
  const ready =
    planName !== "" &&
    Number(amount) > 0 &&
    !overCap &&
    capQor !== undefined &&
    (!paying || payee !== undefined);
  const words = PLAN_KIND[kind];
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
          kind,
          payeeId: payee?.id,
          name: planName,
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

  const often = frequency?.label.toLowerCase() ?? "daily";
  const chatPrompt = paying
    ? `Pay ${payee?.name ?? "my electricity bill"} ${amount || "1"} QOR ${often}${goal ? ` until I've paid ${goal} QOR` : ""}`
    : `Start a savings plan called "${name.trim() || "Holiday"}": save ${
        amount || "0.5"
      } QOR ${often}${goal ? ` until I have ${goal} QOR` : ""}`;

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
              {done.kind === "pay"
                ? "The first payment goes out within a minute. AutoPay refuses anything over the payee's max, and the chain anything over your caps."
                : "The first save goes out within a minute. The chain checks every one against your rule, so a save over your caps is refused."}
            </p>
          </div>
          <div className="flex flex-col gap-4 rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-5 py-5">
            <FactRow
              label={done.kind === "pay" ? "Pays" : "Saves"}
              value={cadence(done)}
            />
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
            {paying ? "New payment plan" : "New savings plan"}
          </h2>
          <p className="text-sm leading-5 text-jumpa-neutral-500">
            {paying
              ? "The agent pays on its own. AutoPay and your rule on chain still check every payment."
              : "The agent saves on its own. Your rule on chain still checks every save."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {KINDS.map((option) => (
            <button
              key={option.kind}
              type="button"
              aria-pressed={option.kind === kind}
              onClick={() => setKind(option.kind)}
              className={cn(
                CHOICE,
                option.kind === kind ? CHOICE_ON : CHOICE_OFF,
              )}
            >
              {option.label}
            </button>
          ))}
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

        {paying ? (
          payees.length ? (
            <fieldset className="flex min-w-0 flex-col">
              <legend className="mb-2.5 flex text-sm leading-4 font-medium text-jumpa-black">
                Who to pay
              </legend>
              <div className="-mx-4.5 flex gap-2 overflow-x-auto px-4.5 [scrollbar-width:none]">
                {payees.map((option) => {
                  const on = option.id === payeeId;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setPayeeId(option.id)}
                      className={cn(
                        "tap flex shrink-0 items-center gap-2 rounded-pill py-1 pr-4 pl-1 text-sm leading-none font-medium whitespace-nowrap active:scale-95",
                        on
                          ? "bg-jumpa-primary-600 text-jumpa-white"
                          : "bg-jumpa-neutral-50 text-jumpa-ink",
                      )}
                    >
                      <PayeeAvatar category={option.category} size="sm" />
                      {option.name}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ) : (
            <p className="rounded-surface bg-jumpa-primary-50 px-4 py-3 text-xs leading-4.5 text-jumpa-primary-950">
              Approve a payee first: the agent can only pay people you approved.{" "}
              <Link
                href="/bills?payee=new"
                className="font-semibold text-jumpa-primary-600"
              >
                Add a payee
              </Link>
            </p>
          )
        ) : null}

        <Field label={paying ? "Name (optional)" : "Name"}>
          <input
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, 40))}
            placeholder={
              paying
                ? (payee?.name ?? "Electricity, Rent, Mum")
                : "Rent, Holiday, New phone"
            }
            autoComplete="off"
            enterKeyHint="next"
            className={INPUT}
          />
        </Field>

        <Field
          label={paying ? "Amount per payment" : "Amount per save"}
          invalid={overCap}
          hint={
            limitQor === undefined
              ? undefined
              : overCap
                ? `Over ${limitQor} QOR, ${limitNote}: it would be refused`
                : `Up to ${limitQor} QOR, ${limitNote}`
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
          <div className="grid grid-cols-5 gap-2">
            {FREQUENCIES.map((option) => {
              const on = option.seconds === everySeconds;
              return (
                <button
                  key={option.seconds}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setEverySeconds(option.seconds)}
                  className={cn(CHOICE, on ? CHOICE_ON : CHOICE_OFF)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <Field
          label={paying ? "Pay in total (optional)" : "Goal (optional)"}
          hint={
            saves
              ? `About ${saves} ${saves === 1 ? words.run : `${words.run}s`}, then the plan ends`
              : paying
                ? "Leave empty to keep paying until you end it"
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
