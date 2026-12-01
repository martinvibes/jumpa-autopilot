"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

/** Sends `/home/chat?q=…` once, then drops it from the URL so a refresh doesn't resend. */
export function DeepLinkPrompt({
  onPrompt,
}: {
  onPrompt: (text: string) => void;
}) {
  const query = useSearchParams().get("q");
  const router = useRouter();
  const sent = useRef(false);

  useEffect(() => {
    if (!query?.trim() || sent.current) return;
    sent.current = true;
    router.replace("/home/chat", { scroll: false });
    onPrompt(query);
  }, [query, onPrompt, router]);

  return null;
}
