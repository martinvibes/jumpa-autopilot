import Image from "next/image";
import { CopyButton } from "@/components/ui/copy-button";
import { CircleCheckIcon } from "@/components/ui/icons/circle-check";

/** Jumpa's profile header: avatar with a network pill, the short qor1 handle, and a copy for the full address. */
export function ProfileIdentity({
  handle,
  address,
  pqc,
}: {
  handle: string;
  address: string;
  /** Whether the wallet's ML-DSA-87 key is registered on chain. */
  pqc: boolean | null;
}) {
  return (
    <div className="flex items-start">
      <span className="relative size-20 shrink-0">
        {/* Placeholder avatar: replace once profiles carry a photo. */}
        <Image
          src="/images/home/avatar.webp"
          alt=""
          width={160}
          height={160}
          priority
          className="size-20 rounded-full bg-jumpa-primary-100 object-cover"
        />
        {/* Centred under the avatar: "Testnet" is wider than the design's tier pill and would run into the name. */}
        <span className="absolute -bottom-1 left-1/2 flex h-4.25 -translate-x-1/2 items-center rounded-pill border border-jumpa-white bg-jumpa-alt-400 px-2 text-2xs leading-none font-semibold whitespace-nowrap text-jumpa-ink">
          Testnet
        </span>
      </span>

      <span className="mt-3.25 ml-5.5 flex min-w-0 flex-1 flex-col">
        <span className="truncate text-base leading-4 font-semibold tracking-jumpa-snug text-jumpa-black">
          {handle}
        </span>
        <span className="mt-1.5 truncate text-xs leading-3 font-medium tracking-jumpa-snug text-jumpa-grey-450">
          Self-custodial · QoreChain
        </span>
        {pqc ? (
          <span className="mt-1 flex items-center gap-0.5 text-2xs leading-4 font-medium text-jumpa-success">
            <CircleCheckIcon className="size-3" />
            Post-quantum secured
          </span>
        ) : null}
      </span>

      <CopyButton
        value={address}
        label="Copy"
        name="Copy wallet address"
        variant="chip"
        className="mt-2 shrink-0"
      />
    </div>
  );
}
