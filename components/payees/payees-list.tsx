"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { HomeSection } from "@/components/home/home-section";
import { PlusIcon } from "@/components/ui/icons/plus";
import { UsersIcon } from "@/components/ui/icons/users";
import type { PayeeView } from "@/lib/chat";
import { AddPayeeSheet } from "./add-payee-sheet";
import { PayeeDetailSheet } from "./payee-detail-sheet";
import { PayeeTile } from "./payee-tile";

/** Approved payees with an Add payee entry; tapping one opens its detail sheet. */
export function PayeesList({
  payees,
  capQor,
  explorers,
}: {
  payees: PayeeView[];
  /** The signed per-payment cap; absent while the agent is off. */
  capQor?: string;
  /** Each payee's address on the explorer, keyed by payee id. */
  explorers: Record<number, string>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const linked = useSearchParams().get("payee") === "new";
  const [adding, setAdding] = useState(linked);
  const [openId, setOpenId] = useState<number | null>(null);
  const open = payees.find((payee) => payee.id === openId);

  // Closing a deep-linked sheet drops `?payee=new`, so a refresh doesn't reopen it.
  const closeAdd = () => {
    setAdding(false);
    if (linked) router.replace(pathname, { scroll: false });
  };

  return (
    <HomeSection
      title="Payees"
      className="gap-4"
      action={
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="tap flex items-center gap-1 text-jumpa-primary-600 active:scale-95"
        >
          <PlusIcon className="size-4" />
          Add payee
        </button>
      }
    >
      {payees.length ? (
        <div className="flex flex-col gap-2.5">
          {payees.map((payee) => (
            <PayeeTile
              key={payee.id}
              payee={payee}
              onOpen={() => setOpenId(payee.id)}
            />
          ))}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="tap flex items-center gap-3 rounded-surface bg-jumpa-neutral-50 p-4 text-left inset-ring-1 inset-ring-jumpa-neutral-100 active:scale-[0.99]"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-panel bg-jumpa-primary-50 text-jumpa-primary-600">
            <UsersIcon className="size-5" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-sm leading-4 font-semibold text-jumpa-black">
              Approve your first payee
            </span>
            <span className="text-xs leading-4 text-jumpa-neutral-500">
              Your electricity bill, your landlord, family: each with its own
              max.
            </span>
          </span>
          <PlusIcon className="size-5 shrink-0 text-jumpa-primary-600" />
        </button>
      )}

      {adding ? (
        <AddPayeeSheet onClose={closeAdd} onAdded={() => router.refresh()} />
      ) : null}
      {open ? (
        <PayeeDetailSheet
          payee={open}
          capQor={capQor}
          explorer={explorers[open.id] ?? ""}
          onClose={() => setOpenId(null)}
          onChanged={(next) => {
            if (!next) setOpenId(null);
            router.refresh();
          }}
        />
      ) : null}
    </HomeSection>
  );
}
