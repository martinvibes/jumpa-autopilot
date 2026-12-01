"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BellIcon } from "@/components/ui/icons/bell";

/** The Home bell. The server seeds the dot; it is asked again on every mount and on return, since reads happen on another screen. */
export function NotificationBell({
  initialUnread,
  className,
}: {
  initialUnread: boolean;
  className: string;
}) {
  const [unread, setUnread] = useState(initialUnread);

  useEffect(() => {
    let live = true;
    const check = async () => {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { unread: number };
        if (live) setUnread(data.unread > 0);
      } catch {
        // Offline: keep the last answer.
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    check();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", check);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", check);
    };
  }, []);

  return (
    <Link
      prefetch
      href="/notifications"
      aria-label={unread ? "Notifications, unread" : "Notifications"}
      className={className}
    >
      <BellIcon className="size-6" />
      {unread ? (
        <span className="absolute top-0.5 right-2 size-2 animate-pulse rounded-full bg-jumpa-danger ring-2 ring-jumpa-neutral-50 motion-reduce:animate-none" />
      ) : null}
    </Link>
  );
}
