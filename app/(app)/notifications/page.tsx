import type { Metadata } from "next";
import { NotificationList } from "@/components/notifications/notification-list";
import { listNotifications } from "@/lib/notifications";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  return (
    <NotificationList initialItems={await listNotifications({ sync: true })} />
  );
}
