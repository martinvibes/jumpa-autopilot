import { CopyButton } from "@/components/ui/copy-button";
import { shorten } from "@/lib/format";

/** A transaction hash on a receipt row, with its copy chip. */
export function TxHash({ hash }: { hash: string }) {
  return (
    <span className="flex items-center gap-2">
      {shorten(hash, 8, 6)}
      <CopyButton
        value={hash}
        variant="chip"
        label="Copy"
        name="Copy transaction hash"
      />
    </span>
  );
}
