import Link from "next/link";
import {
  CardRule,
  CardStatusPill,
  CardTitle,
  ChatCard,
} from "@/components/chat/chat-card";
import {
  saves,
  sortAutomations,
  TRIGGER_STATUS,
} from "@/components/triggers/trigger-meta";
import type { AutomationView } from "@/lib/chat";

/** The saver's smart triggers as the chat lists them; a single one after pausing, resuming or ending it. */
export function TriggersCard({
  automations: raw,
}: {
  automations: AutomationView[];
}) {
  const list = sortAutomations(raw);
  const on = list.filter((a) => a.status === "running").length;
  const one = list.length === 1;
  return (
    <ChatCard>
      <CardTitle title={one ? list[0].name : "Your smart triggers"}>
        <CardStatusPill
          status={
            one
              ? {
                  label: TRIGGER_STATUS[list[0].status].label,
                  tone: list[0].status === "stopped" ? "failed" : "done",
                }
              : { label: `${on} on`, tone: "done" }
          }
        />
      </CardTitle>
      <CardRule />
      <ul className="flex flex-col gap-3.5 px-2.5">
        {list.map((a) => (
          <li key={a.id} className="flex flex-col gap-1.5">
            <span className="flex items-center justify-between gap-3 text-note leading-5">
              <span className="min-w-0 truncate font-medium text-jumpa-black">
                {one ? a.summary : a.name}
              </span>
              {saves(a) ? (
                <span className="shrink-0 font-medium text-jumpa-black">
                  {a.savedQor} QOR
                </span>
              ) : null}
            </span>
            <span className="min-w-0 truncate text-caption leading-3.5 text-jumpa-black/50">
              {one
                ? (a.pausedReason ?? a.lastNote ?? "Nothing to act on yet")
                : `${TRIGGER_STATUS[a.status].label} · ${a.summary}`}
            </span>
          </li>
        ))}
      </ul>
      <Link
        prefetch
        href="/rules"
        className="tap mx-2.5 mt-1 self-start text-caption leading-4 font-semibold text-jumpa-primary-600 active:scale-95"
      >
        Manage triggers
      </Link>
    </ChatCard>
  );
}
