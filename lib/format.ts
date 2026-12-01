/** "6d 23h", "4h 10m" or "12m" until `iso`; "ended" once it has passed. */
export function timeLeft(iso: string, now = Date.now()): string {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return "ended";
  const minutes = Math.floor(ms / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${Math.max(1, minutes)}m`;
}

/** First and last characters of a long address or hash. */
export function shorten(value: string, head = 8, tail = 6): string {
  return value.length <= head + tail + 1
    ? value
    : `${value.slice(0, head)}…${value.slice(-tail)}`;
}

/** A QOR amount for display: at most `places` decimals, trailing zeros dropped. */
export function displayQor(qor: string | null, places = 2): string {
  if (qor === null) return "—";
  const value = Number(qor);
  if (!Number.isFinite(value)) return qor;
  return value.toLocaleString("en-US", { maximumFractionDigits: places });
}

/** One line, no control characters, 40 at most: names go into signed text. */
export function cleanName(name: string) {
  return name
    .replace(/[\p{C}\s]+/gu, " ")
    .trim()
    .slice(0, 40);
}

const CALL_PHRASES: Record<string, string> = {
  "deposit()": "deposit() on your vault",
  "pay()": "pay() to approved payees",
};

/** "deposit() on your vault and pay() to approved payees". */
export function describeCalls(calls: { fn: string }[]): string {
  const phrases = calls.map((c) => CALL_PHRASES[c.fn] ?? c.fn);
  if (!phrases.length) return "deposit() on your vault";
  return phrases.length === 1
    ? phrases[0]
    : `${phrases.slice(0, -1).join(", ")} and ${phrases.at(-1)}`;
}
