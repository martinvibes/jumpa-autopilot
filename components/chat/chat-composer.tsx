"use client";

import Image from "next/image";
import type React from "react";
import { useEffect, useRef } from "react";

/** How tall the field is allowed to grow before it starts scrolling. */
const MAX_LINES = 3;

/** Jumpa's composer, text only: the field grows to three lines, Enter sends on a keyboard. */
export function ChatComposer({
  value,
  onChange,
  onSend,
  disabled = false,
  placeholder = "Tap to start typing...",
}: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const canSend = !disabled && value.trim().length > 0;

  // biome-ignore lint/correctness/useExhaustiveDependencies: value is the trigger, including when the parent clears it after a send
  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    const max = parseFloat(getComputedStyle(field).lineHeight) * MAX_LINES;
    field.style.height = "auto";
    field.style.height = `${Math.min(field.scrollHeight, max)}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const hasKeyboard = window.matchMedia("(pointer: fine)").matches;
    if (e.key === "Enter" && !e.shiftKey && hasKeyboard) {
      e.preventDefault();
      if (canSend) onSend();
    }
  };

  return (
    <div className="relative flex items-end gap-2.5">
      <div className="flex min-h-13 flex-1 items-end gap-2.5 rounded-surface bg-jumpa-white p-1 pl-4">
        {/* 16px minimum stops iPhones zooming into the field. */}
        <textarea
          ref={fieldRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          aria-label="Message Autopilot"
          placeholder={placeholder}
          className="my-3 min-w-0 flex-1 resize-none overflow-y-auto pr-2.5 text-[16px] leading-5 font-medium text-jumpa-black outline-none [scrollbar-width:none] placeholder:text-jumpa-black/30 disabled:opacity-50 md:text-[13px]"
        />
      </div>

      <button
        type="button"
        onClick={onSend}
        disabled={!canSend}
        aria-label="Send message"
        className="tap relative mb-0.75 flex size-11.5 shrink-0 items-center justify-center overflow-hidden rounded-pill bg-jumpa-primary-600 text-jumpa-white shadow-xs hover:bg-jumpa-primary-700 active:scale-95 disabled:opacity-50"
      >
        <Image
          src="/images/chat/send_icon.svg"
          alt=""
          fill
          priority
          className="object-cover"
        />
      </button>
    </div>
  );
}
