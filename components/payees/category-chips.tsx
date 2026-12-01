import { PAYEE_CATEGORIES, type PayeeCategory } from "@/lib/chat";
import { cn } from "@/lib/cn";
import { PAYEE_CATEGORY } from "./payee-meta";

/** Jumpa's bill pills, one per payee category; the picked one turns solid purple. */
export function CategoryChips({
  value,
  onChange,
}: {
  value: PayeeCategory;
  onChange: (next: PayeeCategory) => void;
}) {
  return (
    <fieldset className="flex min-w-0 flex-col">
      <legend className="mb-2.5 flex text-sm leading-4 font-medium text-jumpa-black">
        What is it for
      </legend>
      <div className="-mx-4.5 flex gap-2 overflow-x-auto px-4.5 [scrollbar-width:none]">
        {PAYEE_CATEGORIES.map((category) => {
          const { label, Icon } = PAYEE_CATEGORY[category];
          const on = category === value;
          return (
            <button
              key={category}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(category)}
              className={cn(
                "tap flex shrink-0 items-center gap-1.5 rounded-pill px-4 py-2.5 text-sm leading-none font-medium tracking-jumpa-snug whitespace-nowrap active:scale-95",
                on
                  ? "bg-jumpa-primary-600 text-jumpa-white"
                  : "bg-jumpa-neutral-50 text-jumpa-ink",
              )}
            >
              <Icon className="size-4" />
              {label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
