import Image from "next/image";
import { cn } from "@/lib/cn";

/** QoreChain's official mark (qorechain.io/press), shown as the QOR coin. */
export function QorMark({ size = "sm" }: { size?: "sm" | "md" }) {
  const px = size === "sm" ? 20 : 32;
  return (
    <Image
      src="/coins/qor.webp"
      alt=""
      width={px}
      height={px}
      className={cn(
        "shrink-0 rounded-full object-cover",
        size === "sm" ? "size-5" : "size-8",
      )}
    />
  );
}
