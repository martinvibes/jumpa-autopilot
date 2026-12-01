import Image from "next/image";
import { LocalTime } from "@/components/ui/local-time";
import { cn } from "@/lib/cn";
import type { Notification } from "@/lib/notifications";

/** One feed entry. The whole card opens the notification; unread carries the dot. */
export function NotificationCard({
  item,
  onOpen,
}: {
  item: Notification;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="tap flex w-full flex-col gap-2 rounded-surface border border-jumpa-neutral-90 bg-jumpa-neutral-25/50 px-4 py-3 text-left shadow-jumpa-notice transition-all active:scale-[0.99]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="relative flex size-6 shrink-0 items-center justify-center rounded-xl bg-linear-to-b from-jumpa-primary-600 to-jumpa-primary-400">
            <Image
              src="/logo/mark/lemon.png"
              alt=""
              width={29}
              height={14}
              className="w-3.5"
            />
            {item.read ? null : (
              <span className="absolute top-0 -right-0.75 size-2 rounded-full bg-jumpa-danger ring-2 ring-white">
                <span className="sr-only">Unread</span>
              </span>
            )}
          </span>
          <p
            className={cn(
              "truncate text-xs leading-4 font-semibold",
              item.tone === "danger"
                ? "text-jumpa-rose-500"
                : "text-jumpa-black",
            )}
          >
            {item.title}
          </p>
        </div>
        <span className="shrink-0 text-2xs leading-3.5 font-medium text-jumpa-neutral-265">
          <LocalTime at={item.at} />
        </span>
      </div>

      <span className="-mb-px block h-px w-full bg-jumpa-neutral-90" />

      <p className="line-clamp-2 text-caption leading-4 text-jumpa-neutral-600">
        {item.body}
      </p>
    </button>
  );
}
