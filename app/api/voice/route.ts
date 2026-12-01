import { transcribe } from "@/lib/ai/openrouter";
import { isAudioAttachment, MAX_VOICE_BYTES } from "@/lib/chat-attachments";

/** A voice note in, its transcript out. The audio is not stored. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || !isAudioAttachment(file.type)) {
    return Response.json({ error: "Send an audio file" }, { status: 400 });
  }
  if (file.size > MAX_VOICE_BYTES) {
    return Response.json(
      { error: "That voice note is too long" },
      { status: 413 },
    );
  }
  try {
    const transcript = await transcribe(
      Buffer.from(await file.arrayBuffer()),
      file.type,
    );
    return Response.json({ transcript });
  } catch (err) {
    console.error("[voice]", err);
    return Response.json(
      { error: "Could not hear that. Try again or type it." },
      { status: 502 },
    );
  }
}
