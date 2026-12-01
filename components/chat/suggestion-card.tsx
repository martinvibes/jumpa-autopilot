"use client";

import type { ReactNode } from "react";

/** `prompt` is what gets sent when the label is not a request on its own. */
export type Suggestion = {
  label: string;
  Icon: (props: { className?: string }) => ReactNode;
  prompt?: string;
};

/** Opening prompts, shown until the conversation starts. */
export function SuggestionCard({
  onSelect,
  suggestions,
}: {
  onSelect: (prompt: string) => void;
  suggestions: Suggestion[];
}) {
  return (
    <div className="flex flex-wrap gap-x-1 gap-y-2 rounded-surface bg-jumpa-white px-2 py-2.5">
      {suggestions.map(({ label, Icon, prompt }) => (
        <button
          key={label}
          type="button"
          onClick={() => onSelect(prompt ?? label)}
          className="flex cursor-pointer items-center gap-2 rounded-pill bg-jumpa-neutral-95 px-3 py-2 text-[10px] font-medium whitespace-nowrap text-jumpa-black tap hover:bg-jumpa-neutral-100 active:scale-95"
        >
          <Icon className="size-6 text-jumpa-primary-600" />
          {label}
        </button>
      ))}
    </div>
  );
}
