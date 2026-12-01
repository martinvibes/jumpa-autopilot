"use client";

import Image from "next/image";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import {
  AttachmentMenu,
  type AttachmentSource,
} from "@/components/chat/attachment-menu";
import {
  AttachmentStrip,
  type PendingAttachment,
} from "@/components/chat/attachment-strip";
import { VoiceWave } from "@/components/chat/voice-bar";
import { VoicePreviewPill } from "@/components/chat/voice-preview-pill";
import { CirclePlusIcon } from "@/components/ui/icons/circle-plus";
import { CircleStopIcon } from "@/components/ui/icons/circle-stop";
import { MicrophoneIcon } from "@/components/ui/icons/microphone";
import { XmarkIcon } from "@/components/ui/icons/xmark";
import { useAudioRecorder } from "@/hooks/use-audio-recorder";
import {
  type ChatAttachment,
  formatFileSize,
  isImageAttachment,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENTS,
} from "@/lib/chat-attachments";

/** How tall the field is allowed to grow before it starts scrolling. */
const MAX_LINES = 3;

interface VoiceReview {
  previewUrl: string;
  mime: string;
  size: number;
  duration: number;
  transcribing: boolean;
  transcript: string;
}

/**
 * Jumpa's composer: + opens camera, photos and files, the mic records a voice note
 * that is transcribed for review, and the button turns into send once there is something to send.
 */
export function ChatComposer({
  value,
  onChange,
  onSend,
  disabled = false,
  placeholder = "Tap to start typing...",
}: {
  value: string;
  onChange: (value: string) => void;
  /** `text` overrides the field, for a voice note's transcript. */
  onSend: (attachments?: ChatAttachment[], text?: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [pending, setPending] = useState<PendingAttachment[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [voice, setVoice] = useState<VoiceReview | null>(null);
  const recorder = useAudioRecorder();

  // biome-ignore lint/correctness/useExhaustiveDependencies: value is the trigger, including when the parent clears it after a send
  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    const max = parseFloat(getComputedStyle(field).lineHeight) * MAX_LINES;
    field.style.height = "auto";
    field.style.height = `${Math.min(field.scrollHeight, max)}px`;
  }, [value]);

  const dropPending = (key: string) =>
    setPending((prev) => {
      const item = prev.find((entry) => entry.key === key);
      if (item?.preview) URL.revokeObjectURL(item.preview);
      return prev.filter((entry) => entry.key !== key);
    });

  // Read on pick, so pressing send never waits on a slow file.
  const read = async (key: string, file: File, preview?: string) => {
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/attachments", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const ready: ChatAttachment = { ...data.attachment, url: preview };
      setPending((prev) =>
        prev.map((item) => (item.key === key ? { ...item, ready } : item)),
      );
    } catch (err) {
      dropPending(key);
      setNotice(
        err instanceof Error && err.message
          ? err.message
          : `Could not read "${file.name}". Try again.`,
      );
    }
  };

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const room = MAX_ATTACHMENTS - pending.length;
    if (room <= 0) {
      setNotice(`Up to ${MAX_ATTACHMENTS} files per message.`);
      return;
    }
    const picked = Array.from(files).slice(0, room);
    const accepted = picked.filter((file) => file.size <= MAX_ATTACHMENT_BYTES);
    if (accepted.length < picked.length) {
      setNotice(
        `Files have to be under ${formatFileSize(MAX_ATTACHMENT_BYTES)}; larger ones were left out.`,
      );
    }
    for (const file of accepted) {
      const mime = file.type || "application/octet-stream";
      const preview = isImageAttachment(mime)
        ? URL.createObjectURL(file)
        : undefined;
      const key = crypto.randomUUID();
      setPending((prev) => [
        ...prev,
        { key, name: file.name || "file", mime, size: file.size, preview },
      ]);
      read(key, file, preview);
    }
  };

  // Closing the menu and opening the input in one gesture keeps iOS's picker allowed.
  const openPicker = (source: AttachmentSource) => {
    setMenuOpen(false);
    ({ image: imageRef, file: fileRef, camera: cameraRef })[
      source
    ].current?.click();
  };

  const ready = pending.flatMap((item) => (item.ready ? [item.ready] : []));
  const reading = pending.length !== ready.length;
  const hasText = value.trim().length > 0;
  const sendMode = hasText || pending.length > 0;
  const canSend = !disabled && !reading && (hasText || ready.length > 0);

  const send = () => {
    if (!canSend) return;
    // Previews now belong to the transcript, so they are not revoked here.
    onSend(ready.length ? ready : undefined);
    setPending([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const hasKeyboard = window.matchMedia("(pointer: fine)").matches;
    if (e.key === "Enter" && !e.shiftKey && hasKeyboard) {
      e.preventDefault();
      send();
    }
  };

  const startVoice = async () => {
    if (!recorder.isSupported) {
      setNotice("Voice notes need microphone access in this browser.");
      return;
    }
    if (!(await recorder.startRecording())) {
      setNotice(recorder.error ?? "Could not reach the microphone.");
    }
  };

  const stopVoice = async () => {
    const clip = await recorder.stopRecording();
    if (!clip) return;
    setVoice({
      previewUrl: clip.previewUrl,
      mime: clip.mimeType,
      size: clip.blob.size,
      duration: clip.duration,
      transcribing: true,
      transcript: "",
    });
    try {
      const ext = clip.mimeType.includes("mp4") ? "mp4" : "webm";
      const body = new FormData();
      body.append(
        "file",
        new File([clip.blob], `voice-note.${ext}`, { type: clip.mimeType }),
      );
      const res = await fetch("/api/voice", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setVoice((prev) =>
        prev
          ? { ...prev, transcribing: false, transcript: data.transcript ?? "" }
          : null,
      );
    } catch (err) {
      URL.revokeObjectURL(clip.previewUrl);
      setVoice(null);
      setNotice(
        err instanceof Error && err.message
          ? err.message
          : "Could not hear that. Try again or type it.",
      );
    }
  };

  const noticeBar = notice ? (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-surface bg-jumpa-danger-50 px-3.5 py-2.5 text-xs leading-4 font-medium text-jumpa-danger"
    >
      <span className="min-w-0 flex-1">{notice}</span>
      <button
        type="button"
        onClick={() => setNotice(null)}
        aria-label="Dismiss"
        className="tap shrink-0 active:scale-90"
      >
        <XmarkIcon className="size-4" />
      </button>
    </p>
  ) : null;

  if (recorder.isRecording) {
    return (
      <div className="flex items-end gap-2.5">
        <VoiceWave
          duration={recorder.duration}
          onCancel={recorder.cancelRecording}
        />
        <button
          type="button"
          onClick={stopVoice}
          aria-label="Stop recording"
          className="tap flex size-11.5 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-jumpa-alt-400 text-jumpa-primary-600 active:scale-95"
        >
          <CircleStopIcon className="size-6" />
        </button>
      </div>
    );
  }

  if (voice) {
    return (
      <>
        {noticeBar}
        <VoicePreviewPill
          audioUrl={voice.previewUrl}
          duration={voice.duration}
          isProcessing={voice.transcribing}
          transcript={voice.transcript}
          onTranscriptChange={(transcript) =>
            setVoice((prev) => (prev ? { ...prev, transcript } : null))
          }
          onDiscard={() => {
            URL.revokeObjectURL(voice.previewUrl);
            setVoice(null);
          }}
          onSend={() => {
            const text = voice.transcript.trim();
            if (!text || disabled) {
              setNotice("Nothing was heard in that note. Try again.");
              return;
            }
            onSend(
              [
                {
                  id: crypto.randomUUID(),
                  name: "Voice note",
                  mime: voice.mime,
                  size: voice.size,
                  url: voice.previewUrl,
                },
              ],
              text,
            );
            setVoice(null);
          }}
        />
      </>
    );
  }

  return (
    <>
      {noticeBar}
      <AttachmentStrip items={pending} onRemove={dropPending} />

      <div className="relative flex items-end gap-2.5">
        {menuOpen ? (
          <AttachmentMenu
            onPick={openPicker}
            onClose={() => setMenuOpen(false)}
          />
        ) : null}

        <div className="flex min-h-13 flex-1 items-end gap-2.5 rounded-surface bg-jumpa-white p-1">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Add an attachment"
            aria-expanded={menuOpen}
            className="tap flex h-11 w-11.5 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-jumpa-neutral-250 text-jumpa-grey-600 hover:bg-jumpa-neutral-300 active:scale-95"
          >
            <CirclePlusIcon className="size-6" />
          </button>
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
          onClick={sendMode ? send : startVoice}
          disabled={disabled || (sendMode && !canSend)}
          aria-label={sendMode ? "Send message" : "Record a voice note"}
          className={`tap relative mb-0.75 flex size-11.5 shrink-0 items-center justify-center overflow-hidden rounded-pill active:scale-95 disabled:cursor-not-allowed ${
            sendMode
              ? "shadow-xs"
              : "bg-jumpa-alt-400 text-jumpa-secondary-600 hover:opacity-90"
          }`}
        >
          {sendMode ? (
            <Image
              src="/images/chat/send_icon.svg"
              alt=""
              fill
              priority
              className="object-cover"
            />
          ) : (
            <MicrophoneIcon className="size-6" />
          )}
        </button>
      </div>

      {/* Outside the menu so closing it does not cancel the picker. */}
      <input
        ref={imageRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/*,application/pdf,text/plain,text/csv,application/json"
        multiple
        hidden
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </>
  );
}
