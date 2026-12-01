"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/ui/icons/check";
import { CopyIcon } from "@/components/ui/icons/copy";
import { copyText } from "@/lib/clipboard";

/** A shortened hash that copies in full; the card's explorer link opens it. */
export function TxHash({ hash }: { hash: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(hash)) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }
      }}
      className="tap inline-flex items-center gap-1 font-mono text-xs text-jumpa-black/70"
      aria-label="Copy transaction hash"
    >
      {hash.replace(/^0x/, "").slice(0, 6)}…{hash.slice(-6)}
      {copied ? (
        <CheckIcon className="size-3.5 text-jumpa-success" />
      ) : (
        <CopyIcon className="size-3.5" />
      )}
    </button>
  );
}
