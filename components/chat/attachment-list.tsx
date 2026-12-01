"use client";

import { useEffect, useState } from "react";
import { VoicePlayer } from "@/components/chat/voice-player";
import { FileIcon } from "@/components/ui/icons/file";
import { ImageIcon } from "@/components/ui/icons/image";
import { MicrophoneIcon } from "@/components/ui/icons/microphone";
import { XmarkIcon } from "@/components/ui/icons/xmark";
import {
  type ChatAttachment,
  formatFileSize,
  isAudioAttachment,
  isImageAttachment,
} from "@/lib/chat-attachments";

/** What came with a message: images as thumbnails that zoom in place, voice notes as players, anything else as a file row. */
export function AttachmentList({
  items,
  align,
  transcript,
}: {
  items: ChatAttachment[];
  align: "user" | "agent";
  transcript?: string;
}) {
  const [zoomed, setZoomed] = useState<ChatAttachment | null>(null);
  const [scale, setScale] = useState(1);

  // A chat reopened from history keeps files without their URL; those show as rows.
  const images = items.filter(
    (item) => item.url && isImageAttachment(item.mime),
  );
  const voice = items.filter((item) => isAudioAttachment(item.mime));
  const files = items.filter(
    (item) =>
      !isAudioAttachment(item.mime) &&
      !(item.url && isImageAttachment(item.mime)),
  );

  const close = () => {
    setZoomed(null);
    setScale(1);
  };

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setZoomed(null);
      setScale(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  const side = align === "user" ? "items-end" : "items-start";

  return (
    <>
      <div className={`flex w-full flex-col gap-2 ${side}`}>
        {images.length ? (
          <div
            className={`flex flex-wrap gap-2 ${align === "user" ? "justify-end" : "justify-start"}`}
          >
            {images.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => setZoomed(item)}
                aria-label={`Zoom ${item.name}`}
                className="tap group block size-30 cursor-zoom-in overflow-hidden rounded-surface bg-jumpa-neutral-95 active:scale-[0.98]"
              >
                {/* biome-ignore lint/performance/noImgElement: a blob URL cannot go through next/image */}
                <img
                  src={item.url}
                  alt={item.name}
                  className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
              </button>
            ))}
          </div>
        ) : null}

        {voice.map((item) =>
          item.url ? (
            <VoicePlayer
              key={item.id}
              url={item.url}
              name={item.name}
              align={align}
              transcript={transcript}
            />
          ) : (
            <span
              key={item.id}
              className="flex max-w-full items-start gap-2 rounded-surface bg-jumpa-neutral-95 px-3 py-2.5"
            >
              <MicrophoneIcon className="size-5 shrink-0 text-jumpa-primary-600" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-note leading-4 font-medium text-jumpa-black">
                  Voice note
                </span>
                {transcript ? (
                  <span className="line-clamp-3 text-caption leading-3.5 text-jumpa-neutral-500">
                    {transcript}
                  </span>
                ) : null}
              </span>
            </span>
          ),
        )}

        {files.map((item) => {
          const Icon = isImageAttachment(item.mime) ? ImageIcon : FileIcon;
          return (
            <span
              key={item.id}
              className="flex max-w-full items-center gap-2 rounded-surface bg-jumpa-neutral-95 px-3 py-2.5"
            >
              <Icon className="size-6 shrink-0 text-jumpa-primary-600" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-note leading-4 font-medium text-jumpa-black">
                  {item.name}
                </span>
                <span className="text-caption leading-3.5 text-jumpa-neutral-425">
                  {formatFileSize(item.size)}
                </span>
              </span>
            </span>
          );
        })}
      </div>

      {zoomed ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomed.name}
          className="fixed inset-0 z-50 flex animate-fade items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className="absolute inset-0 cursor-default bg-jumpa-black/80 backdrop-blur-xs"
          />
          <button
            type="button"
            onClick={close}
            aria-label="Close zoomed image"
            className="tap absolute top-4 right-4 z-10 flex size-10 items-center justify-center rounded-full bg-jumpa-white/20 text-jumpa-white backdrop-blur-md active:scale-95"
          >
            <XmarkIcon className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => setScale((prev) => (prev === 1 ? 1.75 : 1))}
            aria-label={scale === 1 ? "Zoom in" : "Zoom out"}
            className={`relative max-h-[85vh] max-w-[90vw] overflow-hidden rounded-2xl ${scale === 1 ? "cursor-zoom-in" : "cursor-zoom-out"}`}
          >
            {/* biome-ignore lint/performance/noImgElement: a blob URL cannot go through next/image */}
            <img
              src={zoomed.url}
              alt={zoomed.name}
              style={{ transform: `scale(${scale})` }}
              className="max-h-[80vh] max-w-[88vw] rounded-xl object-contain transition-transform duration-200 select-none"
            />
          </button>
        </div>
      ) : null}
    </>
  );
}
