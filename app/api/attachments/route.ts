import { readAttachment } from "@/lib/ai/openrouter";
import {
  type ChatAttachment,
  formatFileSize,
  MAX_ATTACHMENT_BYTES,
} from "@/lib/chat-attachments";

// Reading a PDF or a photo of a document can take a while.
export const maxDuration = 60;

/** A file in, a short description of it out. The file itself is not stored. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Attach a file" }, { status: 400 });
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return Response.json(
      {
        error: `Files have to be under ${formatFileSize(MAX_ATTACHMENT_BYTES)}`,
      },
      { status: 413 },
    );
  }
  try {
    const mime = file.type || "application/octet-stream";
    const note = await readAttachment({
      name: file.name,
      mime,
      data: Buffer.from(await file.arrayBuffer()),
    });
    const attachment: ChatAttachment = {
      id: crypto.randomUUID(),
      name: file.name,
      mime,
      size: file.size,
      note,
    };
    return Response.json({ attachment });
  } catch (err) {
    console.error("[attachments]", err);
    return Response.json(
      { error: `Could not read "${file.name}". Try again.` },
      { status: 502 },
    );
  }
}
