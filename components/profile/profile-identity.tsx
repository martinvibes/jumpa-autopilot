import Image from "next/image";

/** Avatar, the saver's short address and the network it lives on. */
export function ProfileIdentity({ name }: { name: string }) {
  return (
    <div className="flex items-center gap-3.5">
      <span className="relative block size-14 shrink-0 rounded-full bg-jumpa-primary-100">
        {/* Placeholder avatar: replace once profiles carry a photo. */}
        <Image
          src="/images/home/avatar.webp"
          alt=""
          width={56}
          height={56}
          className="size-14 rounded-full object-cover"
        />
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="truncate text-base leading-5 font-semibold text-jumpa-black">
          {name}
        </span>
        <span className="text-xs leading-4 text-jumpa-neutral-500">
          Self-custodial saver on QoreChain testnet
        </span>
      </span>
    </div>
  );
}
