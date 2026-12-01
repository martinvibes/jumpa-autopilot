import Image from "next/image";
import { SLIDE_IMAGE } from "@/components/landing/slide-image";
import { cn } from "@/lib/cn";

/** A real 393×852 app screen, framed as a phone display. Size comes from `className`. */
export function PhoneShot({
  src,
  alt,
  sizes,
  slide = false,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  /** Parked off screen in a carousel, so fetch it eagerly at low priority. */
  slide?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-clip rounded-u-28 bg-jumpa-white border-u-6 border-jumpa-ink shadow-landing-mock",
        className,
      )}
    >
      <Image
        src={src}
        width={786}
        height={1704}
        sizes={sizes}
        alt={alt}
        {...(slide ? SLIDE_IMAGE : {})}
        className="size-full object-cover object-top"
      />
    </div>
  );
}
