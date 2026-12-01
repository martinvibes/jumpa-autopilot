/** The chain's refusal, in a few plain words; the full reason stays on the receipt. */
export function refusalSummary(reason?: string): string {
  if (!reason) return "Refused by the chain";
  if (/per-tx limit/i.test(reason)) return "Over the per-save cap";
  if (/daily limit/i.test(reason)) return "Over the daily cap";
  if (/allowed_evm_calls/i.test(reason)) return "Call outside your rule";
  if (/revoked/i.test(reason)) return "Agent key revoked";
  if (/expired/i.test(reason)) return "Agent key expired";
  if (/insufficient/i.test(reason)) return "Not enough QOR in the wallet";
  return reason.length > 48 ? `${reason.slice(0, 48)}…` : reason;
}
