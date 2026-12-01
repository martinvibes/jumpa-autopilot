"use client";

import { useCallback, useState } from "react";
import { ActivityEmpty } from "@/components/activity/activity-list";
import { ActivityRows } from "@/components/activity/activity-rows";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { FactRow } from "@/components/ui/fact-row";
import { CheckIcon } from "@/components/ui/icons/check";
import { LocalTime } from "@/components/ui/local-time";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SettingRule } from "@/components/ui/setting-section";
import { SheetPortal } from "@/components/ui/sheet-portal";
import type { FeedItem } from "@/lib/activity-feed";
import type { PlanView } from "@/lib/chat";
import { shorten } from "@/lib/format";
import { cadence, PLAN_STATUS, percent, planKind } from "./plan-meta";

type Change = "pause" | "resume" | "stop" | "remove";

const BUSY_LABEL: Record<Change, string> = {
  pause: "Pausing…",
  resume: "Resuming…",
  stop: "Ending…",
  remove: "Removing…",
};

/** One plan up close: progress, its payee if it pays one, its own runs, and pause, resume or end. */
export function PlanDetailSheet({
  plan,
  runs,
  onClose,
  onChanged,
}: {
  plan: PlanView;
  /** This plan's latest runs, newest first; each opens its receipt. */
  runs: FeedItem[];
  onClose: () => void;
  /** After a change lands; `null` once the plan is removed. */
  onChanged: (plan: PlanView | null) => void;
}) {
  const [busy, setBusy] = useState<Change | null>(null);
  const [error, setError] = useState<string | null>(null);
  const status = PLAN_STATUS[plan.status];
  const open = plan.status === "running" || plan.status === "paused";

  const close = useCallback(() => {
    if (!busy) onClose();
  }, [busy, onClose]);

  const change = async (action: Change) => {
    setBusy(action);
    setError(null);
    try {
      const res = await fetch(`/api/plans/${plan.id}`, {
        method: action === "remove" ? "DELETE" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: action === "remove" ? undefined : JSON.stringify({ action }),
      });
      const data = (await res.json()) as { plan?: PlanView; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      onChanged(data.plan ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(null);
    }
  };

  const words = planKind(plan);
  const Icon = plan.status === "completed" ? CheckIcon : words.Icon;

  return (
    <SheetPortal onClose={close}>
      <div className="flex flex-col gap-5 pt-2">
        <div className="flex items-center gap-3">
          <span
            className={`flex size-12 shrink-0 items-center justify-center rounded-panel ${status.tile}`}
          >
            <Icon className="size-6" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h2 className="truncate text-lg leading-6 font-semibold text-jumpa-black">
              {plan.name}
            </h2>
            <span className="flex items-center gap-2">
              <span
                className={`shrink-0 rounded-pill px-2 py-0.5 text-2xs leading-3 font-semibold ${status.pill}`}
              >
                {status.label}
              </span>
              <span className="truncate text-xs leading-4 text-jumpa-neutral-500">
                {cadence(plan)}
              </span>
            </span>
          </span>
        </div>

        <div className="flex flex-col gap-2.5 rounded-surface bg-jumpa-primary-950 px-5 py-4.5">
          <span className="text-xs leading-4 text-jumpa-primary-100">
            {words.total}
          </span>
          <span className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-figure leading-8 font-semibold text-jumpa-white">
              {plan.savedQor}
            </span>
            <span className="text-sm leading-5 text-jumpa-primary-100">
              {plan.goalQor ? `of ${plan.goalQor} QOR` : "QOR"}
            </span>
          </span>
          {plan.goalQor ? (
            <>
              <ProgressBar
                value={percent(plan)}
                tone={plan.status === "completed" ? "done" : "onBrand"}
              />
              <span className="text-caption leading-3.5 font-medium text-jumpa-alt-400">
                {percent(plan)}% of the goal
              </span>
            </>
          ) : null}
        </div>

        {plan.pausedReason && plan.status !== "running" ? (
          <p className="rounded-surface bg-jumpa-neutral-95 px-4 py-3 text-xs leading-4.5 text-jumpa-neutral-600">
            {plan.pausedReason}
          </p>
        ) : null}

        <div className="flex flex-col gap-4 rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-5 py-5">
          <FactRow
            label={words.next}
            value={
              plan.status === "running" ? (
                <LocalTime at={plan.nextAt} />
              ) : (
                "Not scheduled"
              )
            }
          />
          <SettingRule />
          {plan.payee ? (
            <>
              <FactRow
                label="Pays"
                value={plan.payee.name}
                note={`${shorten(plan.payee.wallet, 8, 6)} · AutoPay payee #${plan.payee.id}`}
              />
              <SettingRule />
            </>
          ) : null}
          <FactRow
            label="Runs"
            value={plan.runs}
            note={
              plan.lastRunAt ? (
                <>
                  Last <LocalTime at={plan.lastRunAt} />
                </>
              ) : (
                "None yet"
              )
            }
          />
          <SettingRule />
          <FactRow label="Started" value={<LocalTime at={plan.createdAt} />} />
          <SettingRule />
          <FactRow
            label="Signed plan"
            value={shorten(plan.instructionHash, 8, 6)}
            note="secp256k1 + ML-DSA-87, checked before every run"
            action={
              <CopyButton
                value={plan.instructionHash}
                label="Copy"
                name="Copy plan hash"
                variant="chip"
              />
            }
          />
        </div>

        <section className="flex flex-col gap-3">
          <h3 className="text-sm leading-4 font-medium text-jumpa-black">
            Recent runs
          </h3>
          {runs.length ? (
            <ActivityRows items={runs} />
          ) : (
            <ActivityEmpty>
              Each {words.run} this plan makes lands here with the chain&apos;s
              verdict.
            </ActivityEmpty>
          )}
        </section>

        {error ? (
          <p
            role="alert"
            className="text-center text-xs leading-4 text-jumpa-danger"
          >
            {error}
          </p>
        ) : null}

        <div className="flex flex-col gap-2.5">
          {plan.status === "running" ? (
            <Button
              variant="outline"
              size="sheet"
              onClick={() => change("pause")}
              disabled={busy !== null}
            >
              {busy === "pause" ? BUSY_LABEL.pause : "Pause plan"}
            </Button>
          ) : plan.status !== "completed" ? (
            <Button
              variant="brand"
              size="sheet"
              onClick={() => change("resume")}
              disabled={busy !== null}
            >
              {busy === "resume" ? BUSY_LABEL.resume : "Resume plan"}
            </Button>
          ) : null}
          <Button
            variant={plan.status === "running" ? "danger" : "outline"}
            size="sheet"
            onClick={() => change(open ? "stop" : "remove")}
            disabled={busy !== null}
          >
            {busy === "stop" || busy === "remove"
              ? BUSY_LABEL[busy]
              : open
                ? "End plan"
                : "Remove from list"}
          </Button>
          <p className="text-center text-2xs leading-3.5 text-jumpa-neutral-450">
            Pausing or ending takes no signature. {words.kept}
          </p>
        </div>
      </div>
    </SheetPortal>
  );
}
