import Link from "next/link";
import {
  CardRule,
  CardStatusPill,
  CardTitle,
  ChatCard,
} from "@/components/chat/chat-card";
import { PayeeAvatar } from "@/components/payees/payee-avatar";
import { PAYEE_CATEGORY } from "@/components/payees/payee-meta";
import type { PayeeView } from "@/lib/chat";

/** The saver's approved payees as the chat lists them. */
export function PayeesCard({ payees }: { payees: PayeeView[] }) {
  const active = payees.filter((p) => p.active).length;
  return (
    <ChatCard>
      <CardTitle title="Your payees">
        <CardStatusPill
          status={{ label: `${active} approved`, tone: "done" }}
        />
      </CardTitle>
      <CardRule />
      <ul className="flex flex-col gap-3 px-2.5">
        {payees.map((payee) => (
          <li key={payee.id} className="flex items-center gap-2.5">
            <PayeeAvatar
              category={payee.category}
              size="sm"
              muted={!payee.active}
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-note leading-5 font-medium text-jumpa-black">
                {payee.name}
              </span>
              <span className="truncate text-caption leading-3.5 text-jumpa-black/50">
                {PAYEE_CATEGORY[payee.category].label}
                {payee.demo ? " · testnet stand-in" : ""}
              </span>
            </span>
            <span className="shrink-0 text-caption leading-4 font-medium text-jumpa-black">
              up to {payee.maxQor} QOR
            </span>
          </li>
        ))}
      </ul>
      <Link
        prefetch
        href="/bills"
        className="tap mx-2.5 mt-1 self-start text-caption leading-4 font-semibold text-jumpa-primary-600 active:scale-95"
      >
        Manage payees
      </Link>
    </ChatCard>
  );
}
