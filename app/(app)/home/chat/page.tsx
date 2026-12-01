import type { Metadata } from "next";
import { AutopilotChat } from "@/components/autopilot/autopilot-chat";

export const metadata: Metadata = { title: "Chat" };

export default function ChatPage() {
  return <AutopilotChat />;
}
