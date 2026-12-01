"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { LockAltIcon } from "@/components/ui/icons/lock-alt";
import { SettingAction } from "@/components/ui/setting-row";
import { SettingCard } from "@/components/ui/setting-section";
import { SheetPortal } from "@/components/ui/sheet-portal";

/** The kill switch: a confirm sheet, then one owner-signed revoke on chain. */
export function RevokeAgent() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The sheet stays up while the transaction is in flight.
  const close = useCallback(() => {
    if (busy) return;
    setOpen(false);
    setError(null);
  }, [busy]);

  const revoke = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/agent/revoke", { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Revoke failed");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Revoke failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SettingCard>
        <SettingAction
          icon={LockAltIcon}
          label="Revoke agent"
          danger
          onClick={() => setOpen(true)}
        />
      </SettingCard>

      {open ? (
        <SheetPortal onClose={close}>
          <div className="flex flex-col gap-5 pt-2">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-jumpa-danger-50 text-jumpa-danger">
              <LockAltIcon className="size-7" />
            </span>
            <div className="flex flex-col gap-2 text-center">
              <h2 className="text-lg leading-6 font-semibold text-jumpa-black">
                Revoke the agent?
              </h2>
              <p className="text-sm leading-5 text-jumpa-neutral-500">
                Your wallet signs one transaction that removes the agent&apos;s
                key from your account. From the next block the chain refuses
                every save it tries. Your vault and savings stay where they are.
              </p>
            </div>
            {error ? (
              <p
                role="alert"
                className="text-center text-xs leading-4 text-jumpa-danger"
              >
                {error}
              </p>
            ) : null}
            <div className="flex flex-col gap-2.5">
              <Button
                variant="danger"
                size="sheet"
                onClick={revoke}
                disabled={busy}
              >
                {busy ? "Revoking on chain…" : "Revoke agent"}
              </Button>
              <Button
                variant="outline"
                size="sheet"
                onClick={close}
                disabled={busy}
              >
                Keep Autopilot on
              </Button>
            </div>
            <p className="text-center text-2xs leading-3.5 text-jumpa-neutral-450">
              You can link it again from the chat with a newly signed rule.
            </p>
          </div>
        </SheetPortal>
      ) : null}
    </>
  );
}
