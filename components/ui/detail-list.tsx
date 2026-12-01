"use client";

import Image from "next/image";
import { Fragment, useState } from "react";
import { CheckIcon } from "@/components/ui/icons/check";
import { LocalTime } from "@/components/ui/local-time";
import { copyText } from "@/lib/clipboard";

/** One receipt line. `at` renders as a local time; `link` opens in a new tab. */
export interface DetailLine {
  label: string;
  value?: string;
  at?: string;
  copy?: string;
  link?: string;
}

const VALUE = "min-w-0 truncate text-right text-xs leading-5 font-semibold";

function CopyValue({ value, name }: { value: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    if (!(await copyText(value))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={copied ? `${name} copied` : `Copy ${name}`}
      className="flex size-3.75 shrink-0 items-center justify-center tap"
    >
      {copied ? (
        <CheckIcon className="size-3.75 text-jumpa-success" />
      ) : (
        <Image src="/images/receipt/clone.svg" alt="" width={15} height={15} />
      )}
    </button>
  );
}

function Line({ line }: { line: DetailLine }) {
  const text = line.at ? <LocalTime at={line.at} format="long" /> : line.value;
  return (
    <div className="flex h-5 items-center justify-between gap-3 pr-0.5">
      <span className="shrink-0 pl-2 text-xs leading-5 tracking-jumpa-snug text-jumpa-slate-600">
        {line.label}
      </span>
      <span className="flex min-w-0 items-center gap-1">
        {line.link ? (
          <a
            href={line.link}
            target="_blank"
            rel="noopener noreferrer"
            className={`${VALUE} text-jumpa-primary-600`}
          >
            {text}
          </a>
        ) : (
          <span className={`${VALUE} text-jumpa-black`}>{text}</span>
        )}
        {line.copy ? (
          <CopyValue value={line.copy} name={line.label.toLowerCase()} />
        ) : null}
      </span>
    </div>
  );
}

/** Jumpa's receipt rows: label left, value right, split by the dashed divider. */
export function DetailList({ lines }: { lines: DetailLine[] }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-3xl border border-jumpa-surface-faq bg-jumpa-white px-3 pt-4.25 pb-4">
      {lines.map((line, index) => (
        <Fragment key={line.label}>
          {index > 0 ? (
            <div className="-mb-px ml-1.75 h-px overflow-hidden">
              <Image
                src="/images/receipt/divider.svg"
                alt=""
                width={322}
                height={1}
                className="max-w-none"
              />
            </div>
          ) : null}
          <Line line={line} />
        </Fragment>
      ))}
    </div>
  );
}
