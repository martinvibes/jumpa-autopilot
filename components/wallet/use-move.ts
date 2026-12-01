"use client";

import { useState } from "react";
import type { ActionResult } from "@/lib/chat";

export type MoveOutcome = { result: ActionResult; feeQor: string };

/** Posts one money move and holds its outcome or its failure. */
export function useMove(url: string) {
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<MoveOutcome>();
  const [failure, setFailure] = useState<string>();

  const run = async (body: Record<string, string>) => {
    setBusy(true);
    setFailure(undefined);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res
        .json()
        .catch(() => ({}))) as Partial<MoveOutcome> & {
        error?: string;
      };
      if (!res.ok || !data.result)
        throw new Error(data.error ?? "Couldn't reach QoreChain. Try again.");
      setOutcome({ result: data.result, feeQor: data.feeQor ?? "" });
      return true;
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "Something went wrong");
      return false;
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    outcome,
    failure,
    clearFailure: () => setFailure(undefined),
    run,
  };
}
