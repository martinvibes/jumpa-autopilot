import type { CSSProperties, ReactNode } from "react";
import { AgentAvatar } from "@/components/chat/agent-avatar";
import { MessageBubble } from "@/components/chat/message-bubble";
import type { ChatEntry, ChatItem } from "@/lib/chat";
import { cn } from "@/lib/cn";

/** Draws the non-text items; the host owns the cards and their handlers. */
type RenderCard = (
  item: Exclude<ChatItem, { kind: "text" }>,
  entryId: string,
) => ReactNode;

/** The conversation so far. Groups sit 20px apart, items within a group 8px. */
export function Transcript({
  entries,
  renderCard,
}: {
  entries: ChatEntry[];
  renderCard: RenderCard;
}) {
  return (
    <div className="flex flex-1 flex-col gap-5 px-3.5">
      {entries.map((entry) =>
        entry.role === "agent" ? (
          <div key={entry.id} className="flex items-start gap-1">
            <AgentAvatar />
            <Group
              entry={entry}
              from="agent"
              className="w-full max-w-75 items-start"
              renderCard={renderCard}
            />
          </div>
        ) : (
          <Group
            key={entry.id}
            entry={entry}
            from="user"
            className="ml-auto w-full max-w-70 items-end"
            renderCard={renderCard}
          />
        ),
      )}
    </div>
  );
}

function Group({
  entry,
  from,
  className,
  renderCard,
}: {
  entry: ChatEntry;
  from: "user" | "agent";
  className: string;
  renderCard: RenderCard;
}) {
  const isFresh = entry.items.some(
    (item) => item.kind === "text" && item.reveal,
  );
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {entry.items.map((item, index) =>
        item.kind === "text" ? (
          <MessageBubble key={`text-${index}`} from={from} reveal={item.reveal}>
            {item.text}
          </MessageBubble>
        ) : (
          <div
            key={`${item.kind}-${index}`}
            className={cn("w-full", isFresh && "animate-rise stagger")}
            style={{ "--i": index + 3 } as CSSProperties}
          >
            {renderCard(item, entry.id)}
          </div>
        ),
      )}
    </div>
  );
}
