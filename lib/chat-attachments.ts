/** A file or voice note on a message. `url` is a local object URL; files never leave the server. */
export interface ChatAttachment {
  id: string;
  name: string;
  mime: string;
  size: number;
  url?: string;
  /** What the reader model found in the file; the agent reads this, not the file. */
  note?: string;
}

/** A phone photo sits well under this; a video deliberately does not. */
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

/** More than four in one message and the strip stops being readable. */
export const MAX_ATTACHMENTS = 4;

/** A minute of speech is well under this in opus or aac. */
export const MAX_VOICE_BYTES = 8 * 1024 * 1024;

export function isImageAttachment(mime: string) {
  return mime.startsWith("image/");
}

export function isAudioAttachment(mime: string) {
  return mime.startsWith("audio/");
}

/** The size that reads under a file name. */
export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

/** How a message's files reach the agent: one bracketed line each, after the text. */
export function withAttachmentNotes(text: string, files?: ChatAttachment[]) {
  const notes = (files ?? [])
    .filter((file) => file.note)
    .map((file) => `[Attached ${file.name}: ${file.note}]`);
  return [text, ...notes].filter(Boolean).join("\n\n");
}
