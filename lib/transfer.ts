// Client-safe helpers for the money screens; the server re-checks everything.

/** uqor is 10^-6 QOR, so an amount carries at most six decimals. */
export const QOR_DECIMALS = 6;

/** Digits and one point, trimmed to `decimals` places. */
export function sanitiseAmount(value: string, decimals = QOR_DECIMALS): string {
  const clean = value.replace(/[^\d.]/g, "");
  if (clean === ".") return "0.";
  const [whole = "", ...rest] = clean.split(".");
  return rest.length
    ? `${whole || "0"}.${rest.join("").slice(0, decimals)}`
    : whole;
}

/** Thousands separators, as the design prints every entered amount. */
export function formatAmount(value: string): string {
  const [whole = "", decimals] = value.split(".");
  const grouped = whole
    ? Number(whole).toLocaleString("en-US")
    : decimals !== undefined
      ? "0"
      : "";
  return decimals === undefined ? grouped : `${grouped}.${decimals}`;
}

/** Which kind of QoreChain address this looks like, before the server checks its checksum. */
export function addressKind(value: string): "qor" | "evm" | null {
  if (/^qor1[02-9ac-hj-np-z]{38,58}$/.test(value)) return "qor";
  if (/^0x[0-9a-fA-F]{40}$/.test(value)) return "evm";
  return null;
}

/** A QOR string as a number, for comparisons on screen only. */
export const qorNumber = (value: string | null | undefined) =>
  Number((value ?? "").replace(/,/g, "")) || 0;
