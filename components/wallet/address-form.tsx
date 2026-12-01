"use client";

import { type ReactNode, useState } from "react";
import {
  FIELD_INPUT,
  FieldLabel,
  fieldShell,
  PasteAction,
} from "@/components/transfer/field";
import { OptionRow } from "@/components/transfer/option-row";
import { QorMark } from "@/components/transfer/qor-mark";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { CircleInformationIcon } from "@/components/ui/icons/circle-information";
import { GlobeIcon } from "@/components/ui/icons/globe";
import { SearchAltIcon } from "@/components/ui/icons/search-alt";
import { UsersIcon } from "@/components/ui/icons/users";
import { shorten } from "@/lib/format";
import { addressKind } from "@/lib/transfer";
import type { RecentContact } from "@/lib/wallet";

export type AddressForm = {
  address: string;
  /** Set when the address arrived from the clipboard, which the design calls out. */
  pasted: boolean;
};

/** A read-only row in the field's shape: what this testnet send always uses. */
function FixedField({
  label,
  icon,
  value,
}: {
  label: string;
  icon: ReactNode;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel>{label}</FieldLabel>
      <span className={`${fieldShell()} text-jumpa-primary-600`}>
        {icon}
        <span className="text-sm leading-4 font-medium text-jumpa-primary-950">
          {value}
        </span>
      </span>
    </div>
  );
}

/** Address entry with recents; network and asset appear once there is an address. */
export function AddressFormView({
  form,
  ownAddress,
  recents,
  onChange,
  onProceed,
}: {
  form: AddressForm;
  ownAddress: string;
  recents: RecentContact[];
  onChange: (next: AddressForm) => void;
  onProceed: () => void;
}) {
  const [error, setError] = useState<string>();
  const filled = form.address.length > 0;
  const kind = addressKind(form.address.trim());

  const set = (address: string, pasted = false) => {
    setError(undefined);
    onChange({ address, pasted });
  };

  const submit = () => {
    const address = form.address.trim();
    if (!address)
      return setError("Enter the wallet address you are sending to.");
    if (/\s/.test(address))
      return setError("A wallet address cannot contain spaces.");
    if (!addressKind(address))
      return setError(
        "That isn't a QoreChain address. It starts with qor1 or 0x.",
      );
    if (address === ownAddress)
      return setError("That's your own wallet. Pick another address.");
    onProceed();
  };

  return (
    <div className="flex flex-1 flex-col gap-5 pt-6">
      <label className="flex flex-col gap-2">
        <span className="flex items-baseline justify-between gap-3">
          <FieldLabel>{filled ? "Enter wallet address" : "To:"}</FieldLabel>
          {form.pasted ? (
            <span className="text-2xs leading-4 font-medium text-jumpa-primary-600">
              Pasted from clipboard
            </span>
          ) : null}
        </span>

        <span className={fieldShell(Boolean(error))}>
          {filled ? null : (
            <SearchAltIcon
              aria-hidden="true"
              className="size-6 shrink-0 text-jumpa-primary-600"
            />
          )}
          <input
            value={form.address}
            onChange={(event) => set(event.target.value)}
            placeholder="Enter wallet address"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(error)}
            className={FIELD_INPUT}
          />
          {filled ? null : (
            <PasteAction onPaste={(text) => set(text.trim(), true)} />
          )}
        </span>
        <FieldError>{error}</FieldError>
      </label>

      {filled ? (
        <>
          <FixedField
            label="Network"
            icon={<GlobeIcon aria-hidden="true" className="size-6 shrink-0" />}
            value={
              kind === "evm"
                ? "QoreChain testnet (0x, delivered as qor1)"
                : "QoreChain testnet"
            }
          />
          <FixedField label="Asset to send" icon={<QorMark />} value="QOR" />
        </>
      ) : (
        <section className="flex flex-col gap-3">
          <h2 className="text-xs leading-5 font-medium text-jumpa-black">
            Recent accounts
          </h2>
          {recents.length > 0 ? (
            <ul className="flex flex-col gap-4 rounded-surface bg-jumpa-primary-50 px-4 py-4">
              {recents.map((contact) => (
                <li key={contact.address}>
                  <OptionRow
                    media={
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-jumpa-primary-100 text-jumpa-primary-600">
                        <UsersIcon className="size-5" />
                      </span>
                    }
                    title={shorten(contact.address, 10, 6)}
                    caption={contact.last}
                    onClick={() => set(contact.address)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            // Same card as the list, so the slot keeps its shape when a first send fills it.
            <div className="flex flex-col items-center gap-3 rounded-surface bg-jumpa-primary-50 px-4 py-10">
              <span className="flex size-16 items-center justify-center rounded-full bg-jumpa-primary-950 text-jumpa-white">
                <CircleInformationIcon className="size-7" />
              </span>
              <span className="text-base leading-5 font-bold text-jumpa-black">
                No recent accounts
              </span>
            </div>
          )}
        </section>
      )}

      <Button variant="gradient" size="lg" className="mt-auto" onClick={submit}>
        Proceed
      </Button>
    </div>
  );
}
