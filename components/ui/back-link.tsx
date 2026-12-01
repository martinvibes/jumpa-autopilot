"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowBackIcon } from "@/components/ui/icons/arrow-back";
import { CornerUpLeftIcon } from "@/components/ui/icons/corner-up-left";
import { cn } from "@/lib/cn";
import { hasInAppHistory } from "@/lib/nav-history";

/** The three back glyphs the design uses. */
const GLYPH = {
  arrow: <ArrowBackIcon className="size-6 text-jumpa-black" />,
  round: (
    <span className="flex size-11 items-center justify-center rounded-full bg-jumpa-neutral-50 text-jumpa-primary-950">
      <CornerUpLeftIcon className="size-6" />
    </span>
  ),
  corner: <CornerUpLeftIcon className="size-6 text-jumpa-primary-950" />,
} as const;

const LABEL = "text-base leading-4.5 font-medium text-jumpa-primary-950";

/** Steps back through history; `href` is where a direct load, with nothing behind it, goes. */
export function BackLink({
  href,
  variant = "arrow",
  label,
}: {
  href: string;
  variant?: keyof typeof GLYPH;
  /** Word beside the glyph, as the transfer screens draw it. */
  label?: string;
}) {
  const router = useRouter();

  return (
    <Link
      prefetch
      href={href}
      aria-label={label ? undefined : "Go back"}
      onClick={(event) => {
        if (!hasInAppHistory()) return;
        event.preventDefault();
        router.back();
      }}
      className={cn(
        "tap flex items-center active:scale-90",
        label ? "h-11 gap-2 pr-2" : "size-11 justify-center",
      )}
    >
      {GLYPH[variant]}
      {label ? <span className={LABEL}>{label}</span> : null}
    </Link>
  );
}

/** Same glyph as `BackLink`, for stepping back inside a multi-stage screen. */
export function BackButton({
  onClick,
  variant = "arrow",
  label,
}: {
  onClick: () => void;
  variant?: keyof typeof GLYPH;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label ? undefined : "Go back"}
      className={cn(
        "tap flex items-center active:scale-90",
        label ? "h-11 gap-2 pr-2" : "size-11 justify-center",
      )}
    >
      {GLYPH[variant]}
      {label ? <span className={LABEL}>{label}</span> : null}
    </button>
  );
}

/** The back convention as a callback, for a close button that leaves the screen. */
export function useGoBack(href: string): () => void {
  const router = useRouter();

  return () => {
    if (hasInAppHistory()) router.back();
    else router.replace(href);
  };
}
