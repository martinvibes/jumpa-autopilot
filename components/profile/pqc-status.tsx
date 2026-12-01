import { CircleCheckIcon } from "@/components/ui/icons/circle-check";
import { CircleInformationIcon } from "@/components/ui/icons/circle-information";
import { cn } from "@/lib/cn";

/** Whether an account has its ML-DSA-87 key registered on chain. */
export function PqcStatus({ registered }: { registered: boolean | null }) {
  const Icon = registered ? CircleCheckIcon : CircleInformationIcon;
  const text =
    registered === null
      ? "Could not check"
      : registered
        ? "ML-DSA-87 registered"
        : "Not registered";
  return (
    <span
      className={cn(
        "flex items-center gap-1",
        registered ? "text-jumpa-success-700" : "text-jumpa-warning",
      )}
    >
      <Icon className="size-3.5 shrink-0" />
      {text}
    </span>
  );
}
