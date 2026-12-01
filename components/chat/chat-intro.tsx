import { AgentAvatar } from "@/components/chat/agent-avatar";

const TITLE =
  "Start by sending money, swapping assets, or funding your wallet.";

/** Opening state, before anything has been said. */
export function ChatIntro({
  title = TITLE,
  hint,
}: {
  title?: string;
  /** One quieter line under the title. */
  hint?: string;
} = {}) {
  return (
    /* 118px from the viewport top in the design, less the 51px header above it. */
    <div className="flex flex-col px-4.5 pt-[67px]">
      <AgentAvatar />

      <h1 className="mt-10 text-[38px] leading-10 font-medium text-jumpa-black">
        {title}
      </h1>
      {hint ? (
        <p className="mt-4 text-sm leading-5 font-medium text-jumpa-black/50">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
