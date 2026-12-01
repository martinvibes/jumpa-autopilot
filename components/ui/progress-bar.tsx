/** Thin meter. `plain` sits on a white card, `onBrand` on the purple panel, `muted` on an ended plan, `done` once the goal is met. */
const TONE = {
  onBrand: { track: "bg-jumpa-white/20", fill: "bg-jumpa-alt-400" },
  plain: { track: "bg-jumpa-primary-100", fill: "bg-jumpa-primary-600" },
  muted: { track: "bg-jumpa-neutral-100", fill: "bg-jumpa-neutral-300" },
  done: { track: "bg-jumpa-alt-200", fill: "bg-jumpa-alt-500" },
} as const;

export function ProgressBar({
  value,
  tone = "plain",
}: {
  /** 0 to 100. */
  value: number;
  tone?: keyof typeof TONE;
}) {
  return (
    <span
      aria-hidden="true"
      className={`relative block h-1.5 w-full overflow-hidden rounded-pill ${TONE[tone].track}`}
    >
      <span
        className={`block h-full origin-left animate-meter-fill rounded-pill transition-[width] duration-500 ease-jumpa ${TONE[tone].fill}`}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </span>
  );
}
