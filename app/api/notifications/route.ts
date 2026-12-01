import { markNotificationsRead, unreadCount } from "@/lib/notifications";

/** The bell asks this whenever Home comes back into view. */
export async function GET() {
  return Response.json({ unread: await unreadCount() });
}

/** Marks the given notifications read: one when it is opened, a whole tab on Read All. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { ids?: unknown };
  const ids = Array.isArray(body.ids)
    ? body.ids.filter((id): id is string => typeof id === "string")
    : [];
  if (!ids.length)
    return Response.json({ error: "No notifications given" }, { status: 400 });
  return Response.json({ unread: await markNotificationsRead(ids) });
}
