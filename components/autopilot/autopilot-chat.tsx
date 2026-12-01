"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { ChatBackdrop } from "@/components/chat/chat-backdrop";
import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatDock } from "@/components/chat/chat-dock";
import { ChatIntro } from "@/components/chat/chat-intro";
import { ChatTopFade } from "@/components/chat/chat-top-fade";
import {
  type Suggestion,
  SuggestionCard,
} from "@/components/chat/suggestion-card";
import { Transcript } from "@/components/chat/transcript";
import { TypingIndicator } from "@/components/chat/typing-indicator";
import { BadgePercentIcon } from "@/components/ui/icons/badge-percent";
import { CalendarDaysIcon } from "@/components/ui/icons/calendar-days";
import { LockIcon } from "@/components/ui/icons/lock";
import { MoneyBillIcon } from "@/components/ui/icons/money-bill";
import { ReceiptAltIcon } from "@/components/ui/icons/receipt-alt";
import { WalletPlusIcon } from "@/components/ui/icons/wallet-plus";
import type {
  ChatEntry,
  ChatItem,
  ChatTurn,
  LinkedRule,
  RuleProposal,
  ScheduleProposal,
  ScheduleStatus,
} from "@/lib/chat";
import {
  type ChatAttachment,
  isAudioAttachment,
  withAttachmentNotes,
} from "@/lib/chat-attachments";
import { ActionCard } from "./action-card";
import { ActivityCard } from "./activity-card";
import { AutopilotHeader } from "./autopilot-header";
import { DeepLinkPrompt } from "./deep-link-prompt";
import { RevokedCard } from "./revoked-card";
import { RuleCard } from "./rule-card";
import { SavingsCard } from "./savings-card";
import { ScheduleCard } from "./schedule-card";

const SUGGESTIONS: Suggestion[] = [
  {
    label: "Save 0.5 QOR for me",
    Icon: BadgePercentIcon,
    prompt:
      "Save 0.5 QOR at a time for me, never more than 1 QOR per save, for a week",
  },
  { label: "Save 0.5 QOR now", Icon: WalletPlusIcon },
  {
    label: "Save every day",
    Icon: CalendarDaysIcon,
    prompt: "Save 0.5 QOR for me every day",
  },
  { label: "Show my savings", Icon: MoneyBillIcon },
  {
    label: "What did you do?",
    Icon: ReceiptAltIcon,
    prompt: "Show me your recent activity",
  },
  {
    label: "Withdraw my savings",
    Icon: LockIcon,
    prompt: "Withdraw 0.5 QOR from my savings",
  },
];

const newId = () => crypto.randomUUID();

/** The model reads text only: typed words, voice transcripts and the reader's notes on files. */
function toTurns(entries: ChatEntry[]): ChatTurn[] {
  return entries.flatMap((entry) => {
    const words = entry.items.flatMap((item) =>
      item.kind === "text"
        ? [item.text]
        : item.kind === "attachments" && item.transcript
          ? [item.transcript]
          : [],
    );
    const files = entry.items.flatMap((item) =>
      item.kind === "attachments" ? item.items : [],
    );
    const content = withAttachmentNotes(words.join("\n\n"), files);
    if (!content) return [];
    return [
      { role: entry.role === "user" ? "user" : "assistant", content },
    ] as ChatTurn[];
  });
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Something went wrong");
  return data as T;
}

/** Jumpa's chat screen, wired to an agent whose limits live on chain. */
export function AutopilotChat() {
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [draft, setDraft] = useState("");
  const [responding, setResponding] = useState(false);
  const [signing, setSigning] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const endRef = useRef<HTMLDivElement>(null);
  const entriesRef = useRef(entries);
  entriesRef.current = entries;

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll whenever the thread grows
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [entries.length, responding]);

  const addAgent = useCallback(
    (items: ChatItem[]) =>
      setEntries((prev) => [...prev, { id: newId(), role: "agent", items }]),
    [],
  );

  const send = useCallback(
    async (text: string, attachments?: ChatAttachment[]) => {
      const message = text.trim();
      if ((!message && !attachments?.length) || responding) return;
      // A voice note shows as the note itself, with its words behind "View transcript".
      const isVoice = attachments?.some((file) => isAudioAttachment(file.mime));
      const items: ChatItem[] = [];
      if (attachments?.length) {
        items.push({
          kind: "attachments",
          items: attachments,
          transcript: isVoice ? message : undefined,
        });
      }
      if (message && !isVoice) items.push({ kind: "text", text: message });

      const next: ChatEntry[] = [
        ...entriesRef.current,
        { id: newId(), role: "user", items },
      ];
      setEntries(next);
      setDraft("");
      setResponding(true);
      try {
        const { items: reply } = await post<{ items: ChatItem[] }>(
          "/api/chat",
          { turns: toTurns(next) },
        );
        addAgent(reply);
      } catch (err) {
        addAgent([
          {
            kind: "text",
            text: err instanceof Error ? err.message : "Something went wrong",
          },
        ]);
      } finally {
        setResponding(false);
      }
    },
    [responding, addAgent],
  );

  const markLinked = (entryId: string, linked: LinkedRule) =>
    setEntries((prev) =>
      prev.map((entry) =>
        entry.id !== entryId
          ? entry
          : {
              ...entry,
              items: entry.items.map((item) =>
                item.kind === "rule" ? { ...item, linked } : item,
              ),
            },
      ),
    );

  const sign = async (entryId: string, proposal: RuleProposal) => {
    setSigning(entryId);
    try {
      const { rule } = await post<{ rule: LinkedRule }>("/api/rule", {
        proposal,
      });
      markLinked(entryId, rule);
      const link = rule.explorer
        ? `\n\n[View the link tx on explorer](${rule.explorer})`
        : "";
      addAgent([
        {
          kind: "text",
          reveal: true,
          text: `**Signed and enforced on chain.** From now on I can only:\n- save up to **${rule.perSaveCapQor} QOR** at a time\n- move at most **${rule.dailyCapQor} QOR** a day\n- call **deposit()** on your vault, nothing else${link}`,
        },
      ]);
    } catch (err) {
      addAgent([
        {
          kind: "text",
          text: err instanceof Error ? err.message : "Signing failed",
        },
      ]);
    } finally {
      setSigning(null);
    }
  };

  const markStarted = (entryId: string, started: ScheduleStatus) =>
    setEntries((prev) =>
      prev.map((entry) =>
        entry.id !== entryId
          ? entry
          : {
              ...entry,
              items: entry.items.map((item) =>
                item.kind === "schedule" ? { ...item, started } : item,
              ),
            },
      ),
    );

  const startSchedule = async (entryId: string, proposal: ScheduleProposal) => {
    setSigning(entryId);
    try {
      const { schedule } = await post<{ schedule: ScheduleStatus }>(
        "/api/schedule",
        { amountQor: proposal.amountQor, everySeconds: proposal.everySeconds },
      );
      markStarted(entryId, schedule);
      addAgent([
        {
          kind: "text",
          reveal: true,
          text: `**Signed and running.** I'll save **${schedule.amountQor} QOR** ${schedule.every}, starting now.\n- the chain still checks every run against your rule\n- if a run hits your daily cap, I wait for it to reset\n- say **stop saving** any time`,
        },
      ]);
    } catch (err) {
      addAgent([
        {
          kind: "text",
          text: err instanceof Error ? err.message : "Signing failed",
        },
      ]);
    } finally {
      setSigning(null);
    }
  };

  const cancel = (entryId: string) => {
    setDismissed((prev) => new Set(prev).add(entryId));
    addAgent([{ kind: "text", text: "No problem, **nothing was signed**." }]);
  };

  const startOver = () => {
    for (const entry of entries) {
      for (const item of entry.items) {
        if (item.kind !== "attachments") continue;
        for (const file of item.items)
          if (file.url) URL.revokeObjectURL(file.url);
      }
    }
    setEntries([]);
    setDismissed(new Set());
  };

  const started = entries.length > 0;

  return (
    <div className="relative isolate mx-auto flex min-h-dvh max-w-app flex-col pb-4">
      <Suspense fallback={null}>
        <DeepLinkPrompt onPrompt={send} />
      </Suspense>
      <ChatBackdrop soft={started} />
      <AutopilotHeader onNew={startOver} />

      {started ? (
        <>
          <ChatTopFade />
          <div className="flex-1 pt-8 pb-2">
            <Transcript
              entries={entries}
              renderCard={(item, entryId) => {
                switch (item.kind) {
                  case "rule":
                    return (
                      <RuleCard
                        proposal={item.proposal}
                        linked={item.linked}
                        busy={signing === entryId}
                        closed={dismissed.has(entryId)}
                        onSign={() => sign(entryId, item.proposal)}
                        onCancel={() => cancel(entryId)}
                      />
                    );
                  case "action":
                    return <ActionCard result={item.result} />;
                  case "savings":
                    return <SavingsCard snapshot={item.snapshot} />;
                  case "activity":
                    return <ActivityCard entries={item.entries} />;
                  case "revoked":
                    return (
                      <RevokedCard
                        txHash={item.txHash}
                        explorer={item.explorer}
                      />
                    );
                  case "schedule":
                    return (
                      <ScheduleCard
                        proposal={item.proposal}
                        started={item.started}
                        busy={signing === entryId}
                        closed={dismissed.has(entryId)}
                        onSign={() => startSchedule(entryId, item.proposal)}
                        onCancel={() => cancel(entryId)}
                      />
                    );
                }
              }}
            />
            {responding ? (
              <div className="mt-5">
                <TypingIndicator />
              </div>
            ) : null}
            <div ref={endRef} />
          </div>
        </>
      ) : (
        <ChatIntro
          title="Tell me what to save. The chain keeps me to your limits."
          hint="Type, send a voice note, or attach a payslip and I'll suggest a rule."
        />
      )}

      <ChatDock>
        {started ? null : (
          <SuggestionCard suggestions={SUGGESTIONS} onSelect={send} />
        )}
        <ChatComposer
          value={draft}
          onChange={setDraft}
          onSend={(attachments, text) => send(text ?? draft, attachments)}
          disabled={responding || signing !== null}
        />
      </ChatDock>
    </div>
  );
}
