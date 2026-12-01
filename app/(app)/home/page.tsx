import { redirect } from "next/navigation";

// Temporary until the home screen lands.
export default function HomePage() {
  redirect("/home/chat");
}
