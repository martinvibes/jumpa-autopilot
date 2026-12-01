import Image from "next/image";
import Link from "next/link";
import { NotificationBell } from "@/components/notifications/notification-bell";

const HEADER_CONTROL =
  "relative flex size-10 items-center justify-center rounded-row bg-jumpa-neutral-50 text-jumpa-primary-600 tap active:scale-95";

/** Greeting, the network the wallet is on, and the notifications bell. */
export function WalletHeader({
  name,
  unread,
}: {
  name: string;
  /** Seeds the bell's dot. */
  unread: boolean;
}) {
  return (
    <header className="flex items-center justify-between">
      <Link
        prefetch
        href="/profile"
        className="flex items-center gap-2 tap active:scale-95"
      >
        <span className="relative block size-10 shrink-0 rounded-full bg-jumpa-primary-100">
          {/* Placeholder avatar: replace once profiles carry a photo. */}
          <Image
            src="/images/home/avatar.webp"
            alt=""
            width={40}
            height={40}
            priority
            className="size-10 rounded-full object-cover"
          />
        </span>
        <p className="flex flex-col text-sm leading-4 font-bold tracking-jumpa-snug text-jumpa-ink">
          <span className="font-normal text-jumpa-neutral-475">
            Hello<span aria-hidden="true">👋</span>
          </span>
          <span className="max-w-32.5 truncate">{name}</span>
        </p>
      </Link>

      <div className="flex items-center gap-2">
        <span className="flex h-7 items-center gap-1.5 rounded-pill bg-jumpa-primary-50 px-2.5 text-xs leading-none font-medium text-jumpa-primary-600">
          <span className="relative flex size-2">
            <span className="absolute inset-0 animate-ping rounded-full bg-jumpa-success-500 opacity-60 motion-reduce:hidden" />
            <span className="relative size-2 rounded-full bg-jumpa-success-500" />
          </span>
          Testnet
        </span>
        <NotificationBell initialUnread={unread} className={HEADER_CONTROL} />
      </div>
    </header>
  );
}
