import Image from "next/image";

/** A tab with nothing in it yet: the design's crossed-out bell, centred. */
export function NotificationsEmpty() {
  return (
    // The frame centres the bell in the 852 artboard, above the centre of the space under the chips.
    <div className="flex flex-1 flex-col items-center justify-center pb-38 text-center leading-4.5">
      <Image
        src="/images/notifications/no-notifications.svg"
        alt="No notifications"
        width={181}
        height={202}
        className="w-45.25"
      />
      <h2 className="pt-8 text-base font-medium text-jumpa-black">
        No notifications yet
      </h2>
      <p className="pt-2 text-sm leading-3.5 font-medium text-jumpa-grey-300">
        You’re all caught up. We’ll let you know when <br /> there’s something
        worth your attention.
      </p>
    </div>
  );
}
