"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  RECEIVE_OPTIONS,
  RECEIVE_ROW,
  RECEIVE_ROW_PICKED,
  RECEIVE_ROW_RESTING,
  ReceiveOptionBody,
  type ReceiveOptionId,
} from "@/components/transfer/receive-options";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { SheetPortal } from "@/components/ui/sheet-portal";
import { SOON, SoonTag } from "@/components/ui/soon-tag";
import { cn } from "@/lib/cn";

/** "Add money", raised by Deposit on the home card. Picking a row marks it; Continue acts on it. */
export function ReceiveOptionsSheet({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [picked, setPicked] = useState<ReceiveOptionId>();
  const [error, setError] = useState<string>();

  const proceed = () => {
    const option = RECEIVE_OPTIONS.find((entry) => entry.id === picked);
    if (!option) {
      setError("Pick how you want to add money");
      return;
    }
    router.push(option.href);
  };

  return (
    <SheetPortal onClose={onClose}>
      {/* pt-3 tops the handle's own spacing up to the design's 24px. */}
      <div className="flex flex-col items-center gap-4 pt-3">
        <h2 className="text-base leading-4.5 font-semibold text-jumpa-black">
          Add money
        </h2>

        <div className="flex w-full flex-col gap-8">
          <div className="flex w-full flex-col gap-2">
            <ul className="flex w-full flex-col gap-2">
              {RECEIVE_OPTIONS.map((option) => (
                <li key={option.id} className="relative">
                  <button
                    type="button"
                    aria-pressed={picked === option.id}
                    aria-disabled={option.soon}
                    onClick={() => {
                      if (option.soon) return;
                      setPicked(option.id);
                      setError(undefined);
                    }}
                    className={cn(
                      RECEIVE_ROW,
                      picked === option.id
                        ? RECEIVE_ROW_PICKED
                        : RECEIVE_ROW_RESTING,
                      option.soon && SOON,
                    )}
                  >
                    <ReceiveOptionBody option={option} />
                    {option.soon ? (
                      <span className="sr-only">(coming soon)</span>
                    ) : null}
                  </button>
                  {option.soon ? <SoonTag className="-top-1.5 left-6" /> : null}
                </li>
              ))}
            </ul>
            <FieldError>{error}</FieldError>
          </div>

          <Button variant="gradientSheet" size="lg" onClick={proceed}>
            Continue
          </Button>
        </div>
      </div>
    </SheetPortal>
  );
}
