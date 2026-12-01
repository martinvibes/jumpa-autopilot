import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import React from "react";
import { ChevronRightIcon } from "@/components/ui/icons/chevron-right";

export type SettingIconType =
  | ComponentType<SVGProps<SVGSVGElement>>
  | ReactNode;

function Body({
  icon,
  label,
  value,
  brand,
  danger,
}: {
  icon: SettingIconType;
  label: string;
  value?: string;
  brand?: boolean;
  danger?: boolean;
}) {
  const accent = danger ? "text-jumpa-danger" : "text-jumpa-primary-600";

  const renderIcon = () => {
    if (!icon) return null;
    if (React.isValidElement(icon)) {
      return icon;
    }
    if (typeof icon === "function") {
      const IconComponent = icon as ComponentType<SVGProps<SVGSVGElement>>;
      return <IconComponent className={`size-6 shrink-0 ${accent}`} />;
    }
    return null;
  };

  return (
    <span className="flex min-w-0 items-center gap-2">
      {renderIcon()}
      {value ? (
        <span className="flex min-w-0 flex-col gap-1 text-left">
          <span className="truncate text-xs leading-3.5 text-jumpa-black">
            {label}
          </span>
          <span className="truncate text-xs leading-3 font-medium text-jumpa-black">
            {value}
          </span>
        </span>
      ) : (
        <span
          className={`truncate text-xs leading-3 font-medium ${
            danger || brand ? accent : "text-jumpa-black"
          }`}
        >
          {label}
        </span>
      )}
    </span>
  );
}

/** Row that navigates. `value` turns it into the two-line variant; an http(s) `href` opens in a new tab. */
export function SettingLink({
  href,
  icon,
  label,
  value,
  brand,
  danger,
}: {
  href: string;
  icon: SettingIconType;
  label: string;
  value?: string;
  /** Purple label, for the invite row. */
  brand?: boolean;
  /** Red label and chevron, as on `SettingAction`. */
  danger?: boolean;
}) {
  const body = (
    <>
      <Body
        icon={icon}
        label={label}
        value={value}
        brand={brand}
        danger={danger}
      />
      <ChevronRightIcon
        className={`size-5 shrink-0 ${danger ? "text-jumpa-danger" : "text-jumpa-black"}`}
      />
    </>
  );
  const className =
    "flex items-center justify-between gap-3 tap active:scale-[0.99]";
  if (/^https?:/.test(href)) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={className}>
        {body}
      </a>
    );
  }
  return (
    <Link prefetch={false} href={href} className={className}>
      {body}
    </Link>
  );
}

/** Row that runs an action instead of navigating. `danger` tints it red. */
export function SettingAction({
  icon,
  label,
  value,
  onClick,
  danger,
  brand,
}: {
  icon: SettingIconType;
  label: string;
  /** Turns it into the two-line variant, as on `SettingLink`. */
  value?: string;
  onClick: () => void;
  danger?: boolean;
  /** Purple label, as on `SettingLink`. */
  brand?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-between gap-3 tap active:scale-[0.99]"
    >
      <Body
        icon={icon}
        label={label}
        value={value}
        danger={danger}
        brand={brand}
      />
      <ChevronRightIcon
        className={`size-5 shrink-0 ${danger ? "text-jumpa-danger" : "text-jumpa-black"}`}
      />
    </button>
  );
}

/** Row with a trailing control of its own — a toggle, a copy button. */
export function SettingRow({
  icon,
  label,
  value,
  action,
}: {
  icon: SettingIconType;
  label: string;
  value?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Body icon={icon} label={label} value={value} />
      {action}
    </div>
  );
}
