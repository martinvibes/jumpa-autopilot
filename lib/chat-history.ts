import type { ChatEntry } from "@/lib/chat";

// Past conversations, kept in this browser only. Storage can be full, blocked or missing
// (private mode, previews), so every read and write is guarded and failure means "no history".

const KEY = "autopilot.chats.v1";
const ACTIVE_KEY = "autopilot.chats.active";
const MAX_CHATS = 30;
const TITLE_LENGTH = 48;

export interface SavedChat {
  id: string;
  title: string;
  updatedAt: string;
  entries: ChatEntry[];
  /** Entry ids whose drafts the saver turned down. */
  dismissed: string[];
}

export function loadChats(): SavedChat[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as SavedChat[]) : [];
  } catch {
    return [];
  }
}

function writeChats(chats: SavedChat[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(chats));
    return true;
  } catch {
    return false;
  }
}

/** Blob URLs die with the page, so files are kept by name, size and the reader's note only. */
function stripUrls(entries: ChatEntry[]): ChatEntry[] {
  return entries.map((entry) => ({
    ...entry,
    items: entry.items.map((item) =>
      item.kind === "attachments"
        ? { ...item, items: item.items.map(({ url: _url, ...file }) => file) }
        : item,
    ),
  }));
}

/** A reopened chat shows its replies at once instead of typing them out again. */
export function settle(entries: ChatEntry[]): ChatEntry[] {
  return entries.map((entry) => ({
    ...entry,
    items: entry.items.map((item) =>
      item.kind === "text" && item.reveal ? { ...item, reveal: false } : item,
    ),
  }));
}

/** The first thing the saver said, or the first file they sent. */
export function chatTitle(entries: ChatEntry[]): string {
  for (const entry of entries) {
    if (entry.role !== "user") continue;
    for (const item of entry.items) {
      const text =
        item.kind === "text"
          ? item.text
          : item.kind === "attachments"
            ? (item.transcript ?? item.items[0]?.name)
            : undefined;
      const line = text?.replace(/\s+/g, " ").trim();
      if (line)
        return line.length > TITLE_LENGTH
          ? `${line.slice(0, TITLE_LENGTH - 1)}…`
          : line;
    }
  }
  return "New chat";
}

/** Saves or updates one chat at the top of the list; drops the oldest when storage is full. */
export function saveChat(
  chat: Omit<SavedChat, "title" | "updatedAt">,
): SavedChat[] {
  const saved: SavedChat = {
    ...chat,
    title: chatTitle(chat.entries),
    updatedAt: new Date().toISOString(),
    entries: stripUrls(chat.entries),
  };
  const chats = [saved, ...loadChats().filter((c) => c.id !== chat.id)].slice(
    0,
    MAX_CHATS,
  );
  for (let keep = chats.length; keep > 0; keep -= 1)
    if (writeChats(chats.slice(0, keep))) return chats.slice(0, keep);
  // Storage is unavailable: the list still works for this visit.
  return chats;
}

export function deleteChat(id: string): SavedChat[] {
  const chats = loadChats().filter((c) => c.id !== id);
  writeChats(chats);
  return chats;
}

/** The chat that was open last, so leaving the screen and coming back keeps the thread. */
export function readActiveChat(): string | null {
  try {
    return localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

export function writeActiveChat(id: string | null) {
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id);
    else localStorage.removeItem(ACTIVE_KEY);
  } catch {
    // History is a convenience; the chat works without it.
  }
}
