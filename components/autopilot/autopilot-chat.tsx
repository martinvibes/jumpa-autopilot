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
import { MoneyInsertIcon } from "@/components/ui/icons/money-insert";
import { ReceiptAltIcon } from "@/components/ui/icons/receipt-alt";
import { WalletPlusIcon } from "@/components/ui/icons/wallet-plus";
import type {
  AutomationProposal,
  AutomationView,
  ChatEntry,
  ChatItem,
  ChatTurn,
  LinkedRule,
  PayeeProposal,
  PayeeView,
  PlanProposal,
  PlanView,
  RuleProposal,
} from "@/lib/chat";
import {
  type ChatAttachment,
  isAudioAttachment,
  withAttachmentNotes,
} from "@/lib/chat-attachments";
import {
  deleteChat,
  loadChats,
  readActiveChat,
  type SavedChat,
  saveChat,
  settle,
  writeActiveChat,
} from "@/lib/chat-history";
import { ActionCard } from "./action-card";
import { ActivityCard } from "./activity-card";
import { AutopilotHeader } from "./autopilot-header";
import { DeepLinkPrompt } from "./deep-link-prompt";
import { PayeeCard } from "./payee-card";
import { PayeesCard } from "./payees-card";
import { PlanCard } from "./plan-card";
import { PlansCard } from "./plans-card";
import { RevokedCard } from "./revoked-card";
import { RuleCard } from "./rule-card";
import { SavingsCard } from "./savings-card";
import { TriggerCard } from "./trigger-card";
import { TriggersCard } from "./triggers-card";

const SUGGESTIONS: Suggestion[] = [
  {
    label: "Save 0.5 QOR for me",
    Icon: BadgePercentIcon,
    prompt:
      "Save 0.5 QOR at a time for me, never more than 1 QOR per save, for a week",
  },
  { label: "Save 0.5 QOR now", Icon: WalletPlusIcon },
  {
    label: "Start a savings plan",
    Icon: CalendarDaysIcon,
    prompt:
      "Start a savings plan called Holiday: save 0.5 QOR every day until I have 5 QOR",
  },
  {
    label: "Pay my electricity bill",
    Icon: ReceiptAltIcon,
    prompt: "Pay 1 QOR to my electricity bill",
  },
  { label: "Show my plans", Icon: ReceiptAltIcon },
  {
    label: "Save on payday",
    Icon: MoneyInsertIcon,
    prompt: "When money comes in, save 20% of it",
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

/** Entries with their live file URLs, for chats opened during this visit; storage keeps them without. */
const live = new Map<string, ChatEntry[]>();

const revokeUrls = (entries: ChatEntry[] = []) => {
  for (const entry of entries)
    for (const item of entry.items)
      if (item.kind === "attachments")
        for (const file of item.items)
          if (file.url) URL.revokeObjectURL(file.url);
};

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
  const [chatId, setChatId] = useState(newId);
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [draft, setDraft] = useState("");
  const [responding, setResponding] = useState(false);
  const [signing, setSigning] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [chats, setChats] = useState<SavedChat[]>([]);
  // History lives in the browser, so the deep link waits until it has been read.
  const [ready, setReady] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  /** A reopened chat is shown as it was, without moving it to the top of the list. */
  const reopened = useRef(false);

  const open = useCallback((chat: SavedChat) => {
    reopened.current = true;
    const restored = settle(live.get(chat.id) ?? chat.entries);
    entriesRef.current = restored;
    setChatId(chat.id);
    setEntries(restored);
    setDismissed(new Set(chat.dismissed));
    setDraft("");
    writeActiveChat(chat.id);
  }, []);

  useEffect(() => {
    const saved = loadChats();
    setChats(saved);
    const active = saved.find((chat) => chat.id === readActiveChat());
    if (active) open(active);
    setReady(true);
  }, [open]);

  // Every change is kept, so "+" or leaving the screen never loses a thread.
  useEffect(() => {
    if (!ready || !entries.length) return;
    live.set(chatId, entries);
    if (reopened.current) {
      reopened.current = false;
      return;
    }
    setChats(saveChat({ id: chatId, entries, dismissed: [...dismissed] }));
    writeActiveChat(chatId);
  }, [ready, chatId, entries, dismissed]);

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
      // The rule card above carries the explorer link.
      addAgent([
        {
          kind: "text",
          reveal: true,
          text: rule.autopay
            ? `**Signed and enforced on chain.** From now on I can only:\n- move up to **${rule.perSaveCapQor} QOR** at a time\n- move at most **${rule.dailyCapQor} QOR** a day\n- call **deposit()** on your vault and **pay()** to payees you approved, nothing else`
            : `**Signed and enforced on chain.** From now on I can only:\n- save up to **${rule.perSaveCapQor} QOR** at a time\n- move at most **${rule.dailyCapQor} QOR** a day\n- call **deposit()** on your vault, nothing else`,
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

  const markStarted = (entryId: string, started: PlanView) =>
    setEntries((prev) =>
      prev.map((entry) =>
        entry.id !== entryId
          ? entry
          : {
              ...entry,
              items: entry.items.map((item) =>
                item.kind === "plan" ? { ...item, started } : item,
              ),
            },
      ),
    );

  const startPlan = async (entryId: string, proposal: PlanProposal) => {
    setSigning(entryId);
    try {
      const { plan } = await post<{ plan: PlanView }>("/api/plans", {
        name: proposal.name,
        amountQor: proposal.amountQor,
        everySeconds: proposal.everySeconds,
        goalQor: proposal.goalQor,
        kind: proposal.kind,
        payeeId: proposal.payee?.id,
      });
      markStarted(entryId, plan);
      const pays = plan.kind === "pay" && plan.payee;
      const until = plan.goalQor
        ? pays
          ? `, until **${plan.goalQor} QOR** is paid`
          : `, until you have **${plan.goalQor} QOR**`
        : "";
      const what = pays
        ? `pay **${plan.amountQor} QOR** to **${plan.payee?.name}**`
        : `save **${plan.amountQor} QOR**`;
      addAgent([
        {
          kind: "text",
          reveal: true,
          text: `**${plan.name} is signed and running.** I'll ${what} ${plan.every}${until}, starting now.\n- the chain still checks every run against your rule\n- if a run hits your daily cap, I wait for it to reset\n- say **pause ${plan.name}** or **stop ${plan.name}** any time`,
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

  const markAdded = (entryId: string, added: PayeeView) =>
    setEntries((prev) =>
      prev.map((entry) =>
        entry.id !== entryId
          ? entry
          : {
              ...entry,
              items: entry.items.map((item) =>
                item.kind === "payee" ? { ...item, added } : item,
              ),
            },
      ),
    );

  const addPayee = async (entryId: string, proposal: PayeeProposal) => {
    setSigning(entryId);
    try {
      const { payee } = await post<{ payee: PayeeView }>("/api/payees", {
        name: proposal.name,
        category: proposal.category,
        wallet: proposal.wallet,
        maxQor: proposal.maxQor,
      });
      markAdded(entryId, payee);
      addAgent([
        {
          kind: "text",
          reveal: true,
          text: `**${payee.name} is approved on chain.** I can pay up to **${payee.maxQor} QOR** to them at a time, still inside your daily cap.\n- AutoPay refuses any payee you haven't approved\n- say **pay ${payee.name} ${payee.maxQor} QOR**, or set up a monthly payment`,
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

  const markTriggerStarted = (entryId: string, started: AutomationView) =>
    setEntries((prev) =>
      prev.map((entry) =>
        entry.id !== entryId
          ? entry
          : {
              ...entry,
              items: entry.items.map((item) =>
                item.kind === "automation" ? { ...item, started } : item,
              ),
            },
      ),
    );

  const startTrigger = async (
    entryId: string,
    proposal: AutomationProposal,
  ) => {
    setSigning(entryId);
    try {
      const { automation } = await post<{ automation: AutomationView }>(
        "/api/automations",
        {
          kind: proposal.kind,
          percent: proposal.percent,
          floorQor: proposal.floorQor,
          belowQor: proposal.belowQor,
        },
      );
      markTriggerStarted(entryId, automation);
      const next =
        automation.kind === "safety"
          ? "- I check your wallet every minute\n- your plans stay paused until you resume them"
          : "- the chain still checks every save against your rule\n- a save over your caps is refused, never shrunk";
      addAgent([
        {
          kind: "text",
          reveal: true,
          text: `**${automation.name} is signed and on.** ${automation.summary}.\n${next}\n- say **pause ${automation.name}** or **stop ${automation.name}** any time`,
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

  /** "+" keeps the current thread in Recent and opens an empty one. */
  const startNew = useCallback(() => {
    entriesRef.current = [];
    setChatId(newId());
    setEntries([]);
    setDismissed(new Set());
    setDraft("");
    writeActiveChat(null);
  }, []);

  const remove = (id: string) => {
    revokeUrls(live.get(id));
    live.delete(id);
    deleteChat(id);
    setChats((prev) => prev.filter((chat) => chat.id !== id));
    if (id === chatId) startNew();
  };

  const select = (id: string) => {
    const chat = chats.find((c) => c.id === id);
    if (chat) open(chat);
  };

  const prompted = useCallback(
    (text: string) => {
      // A prompt from elsewhere in the app starts its own thread.
      if (entriesRef.current.length) startNew();
      send(text);
    },
    [send, startNew],
  );

  const busy = responding || signing !== null;
  const started = entries.length > 0;

  return (
    <div className="relative isolate mx-auto flex min-h-dvh max-w-app flex-col pb-4">
      {ready ? (
        <Suspense fallback={null}>
          <DeepLinkPrompt onPrompt={prompted} />
        </Suspense>
      ) : null}
      <ChatBackdrop soft={started} />
      <AutopilotHeader
        chats={chats}
        activeId={entries.length ? chatId : null}
        busy={busy}
        onNew={startNew}
        onSelect={select}
        onDelete={remove}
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
                        payments={
                          item.payments ?? Boolean(item.linked?.autopay)
                        }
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
                  case "plan":
                    return (
                      <PlanCard
                        proposal={item.proposal}
                        started={item.started}
                        busy={signing === entryId}
                        closed={dismissed.has(entryId)}
                        onSign={() => startPlan(entryId, item.proposal)}
                        onCancel={() => cancel(entryId)}
                      />
                    );
                  case "plans":
                    return <PlansCard plans={item.plans} />;
                  case "automation":
                    return (
                      <TriggerCard
                        proposal={item.proposal}
                        started={item.started}
                        busy={signing === entryId}
                        closed={dismissed.has(entryId)}
                        onSign={() => startTrigger(entryId, item.proposal)}
                        onCancel={() => cancel(entryId)}
                      />
                    );
                  case "automations":
                    return <TriggersCard automations={item.automations} />;
                  case "payee":
                    return (
                      <PayeeCard
                        proposal={item.proposal}
                        added={item.added}
                        busy={signing === entryId}
                        closed={dismissed.has(entryId)}
                        onSign={() => addPayee(entryId, item.proposal)}
                        onCancel={() => cancel(entryId)}
                      />
                    );
                  case "payees":
                    return <PayeesCard payees={item.payees} />;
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
          title="Tell me what to save or pay. The chain keeps me to your limits."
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
          disabled={busy}
        />
      </ChatDock>
    </div>
  );
}
