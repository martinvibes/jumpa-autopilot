import { BackspaceIcon } from "@/components/ui/icons/backspace";
import { triggerHaptic } from "@/lib/haptics";

const KEY_CLASS =
  "tap flex items-center justify-center rounded-key border border-jumpa-neutral-100 bg-jumpa-neutral-50 " +
  "font-numeric text-4xl leading-9 text-jumpa-black active:scale-95 active:bg-jumpa-neutral-100 " +
  "disabled:opacity-40";

/** On-screen number pad, Jumpa's. Panel chrome stays with the caller. */
export function NumericKeypad({
  onDigit,
  onBackspace,
  disabled,
  className,
  withDecimal = false,
}: {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  /** Locks the pad while the entry is being checked. */
  disabled?: boolean;
  /** Panel around the grid, if the screen calls for one. */
  className?: string;
  /** A decimal point in the bottom-left cell. */
  withDecimal?: boolean;
}) {
  const keys = [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    withDecimal ? "." : "",
    "0",
    "del",
  ];

  return (
    <div className={className}>
      <div className="grid h-69.5 grid-cols-3 grid-rows-4 gap-x-3 gap-y-2.5">
        {keys.map((key) =>
          key === "" ? (
            <span key="blank" />
          ) : key === "del" ? (
            <button
              key={key}
              type="button"
              onClick={() => {
                triggerHaptic("light");
                onBackspace();
              }}
              disabled={disabled}
              aria-label="Delete"
              className={KEY_CLASS}
            >
              <BackspaceIcon className="h-6.5 w-10.25" />
            </button>
          ) : (
            <button
              key={key}
              type="button"
              onClick={() => {
                triggerHaptic("light");
                onDigit(key);
              }}
              disabled={disabled}
              className={KEY_CLASS}
            >
              {key}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
