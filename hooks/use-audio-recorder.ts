"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface RecordedAudio {
  blob: Blob;
  mimeType: string;
  duration: number;
  previewUrl: string;
}

// First the browser supports wins; Safari records mp4, everyone else webm.
const MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/aac",
];

function pickMimeType() {
  if (typeof MediaRecorder.isTypeSupported !== "function") return "";
  return MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

/** Microphone capture for a voice note: start, a seconds counter, stop or cancel. */
export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [isSupported, setIsSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const durationRef = useRef(0);
  const resolveRef = useRef<((value: RecordedAudio | null) => void) | null>(
    null,
  );

  useEffect(() => {
    setIsSupported(
      Boolean(
        typeof navigator.mediaDevices?.getUserMedia === "function" &&
          typeof window.MediaRecorder === "function",
      ),
    );
  }, []);

  const release = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    for (const track of streamRef.current?.getTracks() ?? []) track.stop();
    streamRef.current = null;
  }, []);

  useEffect(() => release, [release]);

  const startRecording = useCallback(async () => {
    setError(null);
    chunksRef.current = [];
    durationRef.current = 0;
    setDuration(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const mimeType = pickMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const type = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        release();
        setIsRecording(false);
        resolveRef.current?.(
          blob.size > 0
            ? {
                blob,
                mimeType: type,
                duration: durationRef.current,
                previewUrl: URL.createObjectURL(blob),
              }
            : null,
        );
        resolveRef.current = null;
      };

      recorder.start(250);
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        durationRef.current += 1;
        setDuration(durationRef.current);
      }, 1000);
      return true;
    } catch (err) {
      release();
      setIsRecording(false);
      const denied =
        err instanceof DOMException &&
        (err.name === "NotAllowedError" || err.name === "SecurityError");
      setError(
        denied
          ? "Microphone access was denied. Allow it in your browser settings to record."
          : "Could not reach the microphone.",
      );
      return false;
    }
  }, [release]);

  const stopRecording = useCallback(
    () =>
      new Promise<RecordedAudio | null>((resolve) => {
        const recorder = recorderRef.current;
        if (!recorder || recorder.state === "inactive") {
          release();
          setIsRecording(false);
          resolve(null);
          return;
        }
        resolveRef.current = resolve;
        recorder.stop();
      }),
    [release],
  );

  const cancelRecording = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.stop();
    }
    release();
    chunksRef.current = [];
    setIsRecording(false);
    setDuration(0);
    resolveRef.current?.(null);
    resolveRef.current = null;
  }, [release]);

  return {
    isRecording,
    duration,
    isSupported,
    error,
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
