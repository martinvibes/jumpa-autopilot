"use client";

import type { CSSProperties } from "react";
import { WAVE_BARS } from "@/components/chat/voice-waveform";
import { XmarkIcon } from "@/components/ui/icons/xmark";

const PILL = "flex min-w-0 flex-1 items-center rounded-surface";

/** Recording, with animated wave bars, duration timer, and cancel button. */
export function VoiceWave({
  duration = 0,
  onCancel,
}: {
  duration?: number;
  onCancel?: () => void;
}) {
  const m = Math.floor(duration / 60);
  const s = duration % 60;
  const timeStr = `${m}:${s < 10 ? "0" : ""}${s}`;

  return (
    <div
      className={`${PILL} h-11.5 justify-between gap-2 bg-jumpa-primary-600 px-3.5 text-jumpa-white`}
    >
      <div className="flex items-center gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel recording"
            title="Cancel recording"
            className="tap shrink-0 text-jumpa-white/80 hover:text-jumpa-white active:scale-90 transition-transform cursor-pointer"
          >
            <XmarkIcon className="size-5" />
          </button>
        )}
        <div className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-jumpa-danger-400 animate-pulse" />
          <span className="text-xs font-semibold tabular-nums tracking-wide">
            {timeStr}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1 overflow-hidden">
        {WAVE_BARS.map((height, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: the bars are a fixed decorative pattern
            key={index}
            style={
              {
                height: Math.min(24, Math.max(6, height * 0.75)),
                "--i": index,
              } as CSSProperties
            }
            className="w-1 shrink-0 animate-wave stagger-bar rounded-full bg-jumpa-alt-400"
          />
        ))}
      </div>
    </div>
  );
}
