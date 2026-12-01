import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { buildFeed, type FeedItem, feedParties } from "@/lib/activity-feed";
import type { PlanStatus } from "@/lib/chat";
import { activityOverview } from "@/lib/overview";
import { describeEvery, type Plan, readPlans } from "@/lib/plans";
import { readState } from "@/lib/state";

// Every move, rule change and plan change as a notification, plus which ones the saver has read.

export type NotificationTab = "transactions" | "activities";

/** `danger` is a move the chain refused, or a transaction that failed. */
export type NotificationTone = "default" | "danger";

export interface Notification {
  id: string;
  tab: NotificationTab;
  tone: NotificationTone;
  title: string;
  body: string;
  at: string;
  read: boolean;
  /** The receipt it opens; without one, `href` is the screen it leads to. */
  receipt?: FeedItem;
  href?: string;
}

type Unread = Omit<Notification, "read">;

// Read state lives in its own file: writing state.json here could drop an activity entry logged mid-write.
const DIR = join(process.cwd(), ".data");
const FILE = join(DIR, "notifications.json");

/** Everything at or before `seenAt` is read, plus `readIds` opened one by one after it. */
interface ReadMarks {
  seenAt?: string;
  readIds: string[];
}

async function readMarks(): Promise<ReadMarks> {
  try {
    const marks = JSON.parse(await readFile(FILE, "utf8")) as ReadMarks;
    return { seenAt: marks.seenAt, readIds: marks.readIds ?? [] };
  } catch {
    return { readIds: [] };
  }
}

async function writeMarks(marks: ReadMarks): Promise<void> {
  await mkdir(DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(marks, null, 2)}\n`);
  await rename(tmp, FILE);
}

const isRead = (item: Unread, marks: ReadMarks) =>
  (marks.seenAt !== undefined && item.at <= marks.seenAt) ||
  marks.readIds.includes(item.id);

const lowerFirst = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1);

/** A feed entry in a sentence. Works off the feed's own fields, so new move kinds need nothing here. */
function fromFeed(item: FeedItem, at: string): Unread {
  const qor = item.amount?.replace(/^[+−-]/, "");
  const base = { id: item.id, at, receipt: item };

  if (item.tone === "owner")
    return {
      ...base,
      tab: "activities",
      tone: "default",
      title: item.title,
      body: `${item.outcome}. ${item.subtitle}.`,
    };

  if (item.tone === "refused" || item.tone === "failed") {
    const reason = item.refusal?.plain ?? item.outcome;
    return {
      ...base,
      tab: "transactions",
      tone: "danger",
      title: `${item.title} ${item.tone === "refused" ? "refused by chain" : "failed"}`,
      body: qor && !reason.includes(qor) ? `${qor} · ${reason}` : reason,
    };
  }

  return {
    ...base,
    tab: "transactions",
    tone: "default",
    title: item.title,
    body: `${qor ? `${qor} ${lowerFirst(item.outcome)}` : item.outcome} · ${item.subtitle}`,
  };
}

/** `state` finishes "<plan name> …" when the change carries no reason. */
const PLAN_CHANGE: Record<PlanStatus, { title: string; state: string }> = {
  running: { title: "Plan resumed", state: "is saving again" },
  paused: { title: "Plan paused", state: "is paused" },
  stopped: { title: "Plan stopped", state: "has ended" },
  completed: { title: "Plan finished", state: "reached its goal" },
};

/** Started, then every recorded change. */
function fromPlan(plan: Plan): Unread[] {
  const goal = plan.goalQor ? ` until ${plan.goalQor} QOR` : "";
  const started: Unread = {
    id: `plan-${plan.id}-started`,
    tab: "activities",
    tone: "default",
    title: "Plan started",
    body: `${plan.name}: ${plan.amountQor} QOR ${describeEvery(plan.everySeconds)}${goal}.`,
    at: plan.createdAt,
    href: "/rules",
  };
  // Plans saved before changes were recorded carry no change time; their last run is the closest.
  const history =
    plan.history ??
    (plan.status === "running"
      ? []
      : [
          {
            at: plan.lastRunAt ?? plan.createdAt,
            status: plan.status,
            reason: plan.pausedReason,
          },
        ]);
  return [
    started,
    ...history.map((change): Unread => {
      const copy = PLAN_CHANGE[change.status];
      const body =
        change.status === "completed" && plan.goalQor
          ? `${plan.name} reached its ${plan.goalQor} QOR goal.`
          : change.reason
            ? `${plan.name}: ${change.reason.replace(/\.$/, "")}.`
            : `${plan.name} ${copy.state}.`;
      return {
        id: `plan-${plan.id}-${change.status}-${change.at}`,
        tab: "activities",
        tone: "default",
        title: copy.title,
        body,
        at: change.at,
        href: "/rules",
      };
    }),
  ];
}

async function collect(sync: boolean): Promise<Unread[]> {
  const [{ activity, events }, plans, parties] = await Promise.all([
    sync
      ? activityOverview()
      : readState().then((s) => ({ activity: s.activity, events: s.events })),
    readPlans(),
    feedParties(),
  ]);
  // Setup txs carry no time, so they never notify.
  const moves = buildFeed({ activity, events, parties }).flatMap((item) =>
    item.at ? [fromFeed(item, item.at)] : [],
  );
  return [...moves, ...plans.flatMap(fromPlan)].sort((a, b) =>
    b.at.localeCompare(a.at),
  );
}

/** Newest first. `sync` pulls incoming transfers from the chain first, as the Activity tab does. */
export async function listNotifications({
  sync = false,
}: {
  sync?: boolean;
} = {}): Promise<Notification[]> {
  const [items, marks] = await Promise.all([collect(sync), readMarks()]);
  return items.map((item) => ({ ...item, read: isRead(item, marks) }));
}

export async function unreadCount(): Promise<number> {
  return (await listNotifications()).filter((item) => !item.read).length;
}

const queue = globalThis as typeof globalThis & {
  __autopilotNotifications?: Promise<unknown>;
};

/** One read-modify-write at a time, so two quick taps never drop a mark. */
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = (queue.__autopilotNotifications ?? Promise.resolve()).then(
    task,
    task,
  );
  queue.__autopilotNotifications = run.catch(() => undefined);
  return run;
}

/** Marks `ids` read and returns how many are left unread. */
export function markNotificationsRead(ids: string[]): Promise<number> {
  return serial(async () => {
    const [items, marks] = await Promise.all([collect(false), readMarks()]);
    const opened = new Set(ids);
    const read = (item: Unread) => opened.has(item.id) || isRead(item, marks);

    // Lift `seenAt` to just under the oldest unread one, so `readIds` stays short.
    const oldestFirst = [...items].reverse();
    const firstUnread = oldestFirst.find((item) => !read(item));
    const top = oldestFirst
      .filter((item) => !firstUnread || item.at < firstUnread.at)
      .at(-1)?.at;
    const seenAt =
      top && (!marks.seenAt || top > marks.seenAt) ? top : marks.seenAt;

    await writeMarks({
      seenAt,
      readIds: items
        .filter((item) => read(item) && (!seenAt || item.at > seenAt))
        .map((item) => item.id),
    });
    return items.filter((item) => !read(item)).length;
  });
}
