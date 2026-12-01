"use client";

import { useCallback, useState } from "react";
import { ActivityEmpty } from "@/components/activity/activity-list";
import { ActivityRows } from "@/components/activity/activity-rows";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { FactRow } from "@/components/ui/fact-row";
import { LocalTime } from "@/components/ui/local-time";
import { SettingRule } from "@/components/ui/setting-section";
import { SheetPortal } from "@/components/ui/sheet-portal";
import type { FeedItem } from "@/lib/activity-feed";
import type { AutomationView } from "@/lib/chat";
import { shorten } from "@/lib/format";
import { brief, saves, TRIGGER_STATUS, template } from "./trigger-meta";

type Change = "pause" | "resume" | "stop" | "remove";

const BUSY_LABEL: Record<Change, string> = {
  pause: "Pausing…",
  resume: "Resuming…",
  stop: "Ending…",
  remove: "Removing…",
};

/** One smart trigger up close: what it watches, what it did, and pause, resume or end. */
export function TriggerDetailSheet({
  automation: a,
  runs,
  onClose,
  onChanged,
}: {
  automation: AutomationView;
  /** This trigger's latest saves, newest first; each opens its receipt. */
  runs: FeedItem[];
  onClose: () => void;
  /** After a change lands; `null` once the trigger is removed. */
  onChanged: (automation: AutomationView | null) => void;
}) {
  const [busy, setBusy] = useState<Change | null>(null);
  const [error, setError] = useState<string | null>(null);
  const status = TRIGGER_STATUS[a.status];
  const { Icon, watches } = template(a.kind);
  const open = a.status !== "stopped";

  const close = useCallback(() => {
    if (!busy) onClose();
  }, [busy, onClose]);

  const change = async (action: Change) => {
    setBusy(action);
    setError(null);
    try {
      const res = await fetch(`/api/automations/${a.id}`, {
        method: action === "remove" ? "DELETE" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: action === "remove" ? undefined : JSON.stringify({ action }),
      });
      const data = (await res.json()) as {
        automation?: AutomationView;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      onChanged(data.automation ?? null);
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
          <span
            className={`flex size-12 shrink-0 items-center justify-center rounded-panel ${status.tile}`}
          >
            <Icon className="size-6" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h2 className="truncate text-lg leading-6 font-semibold text-jumpa-black">
              {a.name}
            </h2>
            <span className="flex items-center gap-2">
              <span
                className={`shrink-0 rounded-pill px-2 py-0.5 text-2xs leading-3 font-semibold ${status.pill}`}
              >
                {status.label}
              </span>
              <span className="truncate text-xs leading-4 text-jumpa-neutral-500">
                Smart trigger
              </span>
            </span>
          </span>
        </div>

        <div className="flex flex-col gap-2.5 rounded-surface bg-jumpa-primary-950 px-5 py-4.5">
          <span className="text-xs leading-4 text-jumpa-primary-100">
            {saves(a) ? "Saved by this trigger" : "Pauses your plans below"}
          </span>
          <span className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-figure leading-8 font-semibold text-jumpa-white">
              {saves(a) ? a.savedQor : a.belowQor}
            </span>
            <span className="text-sm leading-5 text-jumpa-primary-100">
              QOR
            </span>
          </span>
          <span className="text-caption leading-3.5 font-medium text-jumpa-alt-400">
            {a.summary}
          </span>
        </div>

        {a.pausedReason && a.status !== "running" ? (
          <p className="rounded-surface bg-jumpa-neutral-95 px-4 py-3 text-xs leading-4.5 text-jumpa-neutral-600">
            {a.pausedReason}
          </p>
        ) : null}

        <div className="flex flex-col gap-4 rounded-surface border border-jumpa-neutral-60 bg-jumpa-neutral-50 px-5 py-5">
          <FactRow label="Watches" value={watches} />
          <SettingRule />
          <FactRow label="Does" value={brief(a)} />
          {a.nextCheckAt && a.status === "running" ? (
            <>
              <SettingRule />
              <FactRow
                label="Next check"
                value={<LocalTime at={a.nextCheckAt} />}
              />
            </>
          ) : null}
          <SettingRule />
          <FactRow
            label={saves(a) ? "Saves" : "Fired"}
            value={a.runs}
            note={
              a.lastRunAt ? (
                <>
                  Last <LocalTime at={a.lastRunAt} />
                </>
              ) : (
                "None yet"
              )
            }
          />
          <SettingRule />
          <FactRow label="Started" value={<LocalTime at={a.createdAt} />} />
          <SettingRule />
          <FactRow
            label="Signed trigger"
            value={shorten(a.instructionHash, 8, 6)}
            note="secp256k1 + ML-DSA-87, checked before every run"
            action={
              <CopyButton
                value={a.instructionHash}
                label="Copy"
                name="Copy trigger hash"
                variant="chip"
              />
            }
          />
        </div>

        <section className="flex flex-col gap-3">
          <h3 className="text-sm leading-4 font-medium text-jumpa-black">
            {saves(a) ? "Recent saves" : "Recent stops"}
          </h3>
          {saves(a) && runs.length ? (
            <ActivityRows items={runs} />
          ) : !saves(a) && a.log?.length ? (
            <ul className="flex flex-col gap-3 rounded-surface bg-jumpa-neutral-50 px-4 py-4">
              {a.log.map((entry) => (
                <li key={entry.at} className="flex flex-col gap-0.5">
                  <span className="text-xs leading-4 font-medium text-jumpa-black">
                    {entry.note}
                  </span>
                  <span className="text-caption leading-3.5 text-jumpa-neutral-500">
                    <LocalTime at={entry.at} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <ActivityEmpty>
              {saves(a)
                ? "Each save this trigger makes lands here with the chain's verdict."
                : "Each time the wallet drops below the line, what it paused lands here."}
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
          {a.status === "running" ? (
            <Button
              variant="outline"
              size="sheet"
              onClick={() => change("pause")}
              disabled={busy !== null}
            >
              {busy === "pause" ? BUSY_LABEL.pause : "Pause trigger"}
            </Button>
          ) : (
            <Button
              variant="brand"
              size="sheet"
              onClick={() => change("resume")}
              disabled={busy !== null}
            >
              {busy === "resume" ? BUSY_LABEL.resume : "Resume trigger"}
            </Button>
          )}
          <Button
            variant={a.status === "running" ? "danger" : "outline"}
            size="sheet"
            onClick={() => change(open ? "stop" : "remove")}
            disabled={busy !== null}
          >
            {busy === "stop" || busy === "remove"
              ? BUSY_LABEL[busy]
              : open
                ? "End trigger"
                : "Remove from list"}
          </Button>
          <p className="text-center text-2xs leading-3.5 text-jumpa-neutral-450">
            Pausing or ending takes no signature. Saves already made stay in
            your vault.
          </p>
        </div>
      </div>
    </SheetPortal>
  );
}
