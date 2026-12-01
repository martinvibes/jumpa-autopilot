"use client";

import { useEffect, useRef, useState } from "react";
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
import { LockIcon } from "@/components/ui/icons/lock";
import { MoneyBillIcon } from "@/components/ui/icons/money-bill";
import { WalletPlusIcon } from "@/components/ui/icons/wallet-plus";
import type {
  ChatEntry,
  ChatItem,
  ChatTurn,
  LinkedRule,
  RuleProposal,
} from "@/lib/chat";
import { ActionCard } from "./action-card";
import { AutopilotHeader } from "./autopilot-header";
import { RuleCard } from "./rule-card";
import { SavingsCard } from "./savings-card";

const SUGGESTIONS: Suggestion[] = [
  {
    label: "Save 0.5 QOR for me",
    Icon: BadgePercentIcon,
    prompt:
      "Save 0.5 QOR at a time for me, never more than 1 QOR per save, for a week",
  },
  { label: "Save 0.5 QOR now", Icon: WalletPlusIcon },
  { label: "Show my savings", Icon: MoneyBillIcon },
  {
    label: "Withdraw my savings",
    Icon: LockIcon,
    prompt: "Withdraw 0.5 QOR from my savings",
  },
];

const newId = () => crypto.randomUUID();

/** The model reads text only; cards are summarised by the reply that came with them. */
function toTurns(entries: ChatEntry[]): ChatTurn[] {
  return entries.flatMap((entry) =>
    entry.items
      .filter((item) => item.kind === "text")
      .map((item) => ({
        role:
          entry.role === "user" ? ("user" as const) : ("assistant" as const),
        content: item.text,
      })),
  );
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

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll whenever the thread grows
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [entries.length, responding]);

  const addAgent = (items: ChatItem[]) =>
    setEntries((prev) => [...prev, { id: newId(), role: "agent", items }]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || responding) return;
    const next: ChatEntry[] = [
      ...entries,
      { id: newId(), role: "user", items: [{ kind: "text", text: message }] },
    ];
    setEntries(next);
    setDraft("");
    setResponding(true);
    try {
      const { items } = await post<{ items: ChatItem[] }>("/api/chat", {
        turns: toTurns(next),
      });
      addAgent(items);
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
  };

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
      addAgent([
        {
          kind: "text",
          reveal: true,
          text: `Signed and on chain. I can now save up to ${rule.perSaveCapQor} QOR at a time and ${rule.dailyCapQor} QOR a day, into your vault only.`,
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
    addAgent([{ kind: "text", text: "No problem, nothing was signed." }]);
  };

  const started = entries.length > 0;

  return (
    <div className="relative isolate mx-auto flex min-h-dvh max-w-app flex-col pb-4">
      <ChatBackdrop soft={started} />
      <AutopilotHeader
        onNew={() => {
          setEntries([]);
          setDismissed(new Set());
        }}
      />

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
        <ChatIntro title="Tell me what to save. The chain keeps me to your limits." />
      )}

      <ChatDock>
        {started ? null : (
          <SuggestionCard suggestions={SUGGESTIONS} onSelect={send} />
        )}
        <ChatComposer
          value={draft}
          onChange={setDraft}
          onSend={() => send(draft)}
          disabled={responding || signing !== null}
        />
      </ChatDock>
    </div>
  );
}
