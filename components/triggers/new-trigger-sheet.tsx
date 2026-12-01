"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import {
  Field,
  INPUT,
  sanitiseQor,
  Unit,
} from "@/components/plans/new-plan-sheet";
import { OptionRow } from "@/components/transfer/option-row";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { FactRow } from "@/components/ui/fact-row";
import { ArrowBackIcon } from "@/components/ui/icons/arrow-back";
import { CheckIcon } from "@/components/ui/icons/check";
import { SettingRule } from "@/components/ui/setting-section";
import { SheetPortal } from "@/components/ui/sheet-portal";
import type { AutomationKind, AutomationView } from "@/lib/chat";
import { shorten } from "@/lib/format";
import { chatWith } from "@/lib/routes";
import { brief, TEMPLATES, template } from "./trigger-meta";

/** Six places at most, then trailing zeros dropped: "0.2", not "0.200000". */
const qor = (value: number) => value.toFixed(6).replace(/\.?0+$/, "") || "0";

/** Whole percent, 1 to 100. */
const sanitisePercent = (raw: string) => raw.replace(/\D/g, "").slice(0, 3);

/** Pick a template, set its one figure, sign once. */
export function NewTriggerSheet({
  capQor,
  walletQor,
  taken,
  onClose,
  onCreated,
  onOpenExisting,
}: {
  /** The signed per-save cap; absent while no rule is linked. */
  capQor?: string;
  /** The wallet right now, for the floor's preview. */
  walletQor?: string;
  /** Kinds that already have an open trigger, mapped to its id. */
  taken: Partial<Record<AutomationKind, string>>;
  onClose: () => void;
  onCreated: (automation: AutomationView) => void;
  onOpenExisting: (id: string) => void;
}) {
  const [kind, setKind] = useState<AutomationKind | null>(null);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<AutomationView | null>(null);

  // The sheet stays up while the signature is in flight.
  const close = useCallback(() => {
    if (!busy) onClose();
  }, [busy, onClose]);

  const pick = (next: AutomationKind) => {
    const existing = taken[next];
    if (existing) return onOpenExisting(existing);
    setKind(next);
    setValue("");
    setError(null);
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
              {done.name} is on
            </h2>
            <p className="text-sm leading-5 text-jumpa-neutral-500">
              {done.kind === "safety"
                ? "It watches your wallet from now on and pauses your plans the moment it drops below the line."
                : "It acts on its own from now on. The chain checks every save against your rule, so one over your caps is refused, never shrunk."}
            </p>
          </div>
          <div className="flex flex-col gap-4 rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-5 py-5">
            <FactRow label="Does" value={brief(done)} />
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
              note="sha256 of the signed trigger"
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

  if (!kind) {
    return (
      <SheetPortal onClose={close}>
        <div className="flex flex-col gap-5 pt-2">
          <div className="flex flex-col gap-1.5 text-center">
            <h2 className="text-lg leading-6 font-semibold text-jumpa-black">
              New smart trigger
            </h2>
            <p className="text-sm leading-5 text-jumpa-neutral-500">
              The agent acts when something happens, not on a clock. Your rule
              on chain still checks every save.
            </p>
          </div>
          <ul className="flex flex-col gap-6 rounded-surface bg-jumpa-neutral-50 px-5 py-4">
            {TEMPLATES.map((t) => (
              <li key={t.kind}>
                <OptionRow
                  Icon={t.Icon}
                  title={t.title}
                  caption={
                    taken[t.kind] ? "Already set up · tap to open" : t.caption
                  }
                  onClick={() => pick(t.kind)}
                />
              </li>
            ))}
          </ul>
          <Link
            href={chatWith("When money comes in, save 20% of it")}
            className="tap text-center text-xs leading-4 font-semibold text-jumpa-primary-600 active:scale-95"
          >
            Or set one up in chat
          </Link>
        </div>
      </SheetPortal>
    );
  }

  const t = template(kind);
  const number = Number(value);
  const needsRule = kind !== "safety" && capQor === undefined;
  const valid =
    kind === "sweep"
      ? number >= 1 && number <= 100
      : value !== "" && number > 0;
  const ready = valid && !needsRule;

  const field =
    kind === "sweep"
      ? {
          label: "Share of each transfer",
          placeholder: "20",
          unit: "%",
          hint:
            value && !valid
              ? "Pick between 1% and 100%"
              : `Of 1 QOR in, ${qor((number || 20) / 100)} QOR is saved.${
                  capQor
                    ? ` A sweep over your ${capQor} QOR per-save cap is refused, not shrunk.`
                    : ""
                }`,
        }
      : kind === "floor"
        ? {
            label: "Keep in your wallet",
            placeholder: "5",
            unit: "QOR",
            hint:
              walletQor && valid
                ? Number(walletQor) > number
                  ? `You hold ${walletQor} QOR: ${qor(Number(walletQor) - number)} QOR would be saved at the first check.`
                  : `You hold ${walletQor} QOR, at or under the floor: nothing to save yet.`
                : "Checked every 5 minutes. Everything above it goes to your vault.",
          }
        : {
            label: "Pause plans below",
            placeholder: "2",
            unit: "QOR",
            hint: "Checked every minute. Plans stay paused until you resume them.",
          };

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          ...(kind === "sweep"
            ? { percent: number }
            : kind === "floor"
              ? { floorQor: value }
              : { belowQor: value }),
        }),
      });
      const data = (await res.json()) as {
        automation?: AutomationView;
        error?: string;
      };
      if (!res.ok || !data.automation)
        throw new Error(data.error ?? "Could not start");
      setDone(data.automation);
      onCreated(data.automation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start");
    } finally {
      setBusy(false);
    }
  };

  const chatPrompt =
    kind === "sweep"
      ? `When money comes in, save ${value || "20"}% of it`
      : kind === "floor"
        ? `Keep ${value || "5"} QOR in my wallet and save the rest`
        : `Pause my plans if my wallet drops below ${value || "2"} QOR`;

  return (
    <SheetPortal onClose={close}>
      <form
        className="flex flex-col gap-5 pt-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (ready && !busy) start();
        }}
      >
        <div className="relative flex flex-col gap-1.5 text-center">
          <button
            type="button"
            onClick={() => setKind(null)}
            disabled={busy}
            aria-label="All triggers"
            className="tap absolute top-0 left-0 flex size-6 items-center justify-center text-jumpa-black active:scale-95"
          >
            <ArrowBackIcon className="size-5" />
          </button>
          <h2 className="text-lg leading-6 font-semibold text-jumpa-black">
            {t.title}
          </h2>
          <p className="text-sm leading-5 text-jumpa-neutral-500">
            {t.caption}.
          </p>
        </div>

        {needsRule ? (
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

        <Field
          label={field.label}
          hint={field.hint}
          invalid={kind === "sweep" && value !== "" && !valid}
        >
          <input
            value={value}
            onChange={(event) =>
              setValue(
                kind === "sweep"
                  ? sanitisePercent(event.target.value)
                  : sanitiseQor(event.target.value),
              )
            }
            inputMode={kind === "sweep" ? "numeric" : "decimal"}
            placeholder={field.placeholder}
            autoComplete="off"
            className={INPUT}
          />
          <Unit>{field.unit}</Unit>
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
