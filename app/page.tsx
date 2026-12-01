import { redirect } from "next/navigation";

// Temporary until the landing page lands.
export default function Root() {
  redirect("/home");
}
