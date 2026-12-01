"use client";

import { useSyncExternalStore } from "react";

const FORMATS = {
  /** "15:10" */
  clock: { hour: "2-digit", minute: "2-digit" },
  /** "1 Dec, 15:10" */
  short: { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" },
  /** "1 Dec 2026, 15:10" */
  long: {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

const noop = () => () => {};

/** A time in the viewer's own zone; the server renders UTC until the browser takes over. */
export function LocalTime({
  at,
  format = "short",
}: {
  at: string;
  format?: keyof typeof FORMATS;
}) {
  const local = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const text = new Date(at).toLocaleString("en-GB", {
    ...FORMATS[format],
    timeZone: local ? undefined : "UTC",
  });
  return (
    <time dateTime={at} suppressHydrationWarning>
      {local ? text : `${text} UTC`}
    </time>
  );
}
