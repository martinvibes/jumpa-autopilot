import Link from "next/link";
import { Fragment } from "react";
import { PayeeAvatar } from "@/components/payees/payee-avatar";
import { PAYEE_CATEGORY } from "@/components/payees/payee-meta";
import {
  SettingCard,
  SettingRule,
  SettingSection,
} from "@/components/ui/setting-section";
import type { PayeeView } from "@/lib/chat";

/** The only addresses pay() can reach, each with the most AutoPay lets one payment send. */
export function RulePayees({ payees }: { payees: PayeeView[] }) {
  return (
    <SettingSection label="Approved payees">
      <SettingCard>
        {payees.length ? (
          payees.map((payee, index) => (
            <Fragment key={payee.id}>
              {index ? <SettingRule /> : null}
              <div className="flex items-center gap-3">
                <PayeeAvatar category={payee.category} size="sm" />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-xs leading-4 font-semibold text-jumpa-black">
                    {payee.name}
                  </span>
                  <span className="truncate text-2xs leading-3.5 text-jumpa-neutral-500">
                    {PAYEE_CATEGORY[payee.category].label} · #{payee.id}
                  </span>
                </span>
                <span className="shrink-0 text-xs leading-4 font-semibold text-jumpa-black">
                  up to {payee.maxQor} QOR
                </span>
              </div>
            </Fragment>
          ))
        ) : (
          <p className="text-xs leading-4.5 text-jumpa-neutral-500">
            No payees yet, so pay() has nowhere to send. Approve one and the
            agent can pay it, up to the max you set.
          </p>
        )}
      </SettingCard>
      <Link
        prefetch
        href="/bills"
        className="tap self-center py-1 text-xs leading-4 font-semibold text-jumpa-primary-600 active:scale-95"
      >
        Manage payees
      </Link>
    </SettingSection>
  );
}
