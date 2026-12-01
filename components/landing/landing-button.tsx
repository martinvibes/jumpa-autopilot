import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

const TONE = {
  primary: "bg-jumpa-primary-600 text-jumpa-white",
  /** Secondary action beside a primary pill. */
  outline:
    "bg-jumpa-white text-jumpa-primary-600 inset-ring inset-ring-jumpa-primary-100",
} as const;

/** Pill link. Size and type come from the caller's `className`. */
export function LandingButton({
  href,
  tone = "primary",
  className,
  style,
  children,
}: {
  href: string;
  tone?: keyof typeof TONE;
  className?: string;
  /** Reveal stagger only (`revealStep`). */
  style?: CSSProperties;
  children: ReactNode;
}) {
  const classes = cn(
    "tap inline-flex items-center justify-center gap-6 whitespace-nowrap rounded-full font-semibold active:scale-[0.98]",
    TONE[tone],
    className,
  );

  // `next/link` cannot carry an off-site URL.
  if (!href.startsWith("/") && !href.startsWith("#")) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
        style={style}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={classes} style={style}>
      {children}
    </Link>
  );
}
