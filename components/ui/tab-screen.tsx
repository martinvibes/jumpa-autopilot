import type { ReactNode } from "react";

/** A tab root: its title under the status bar, then the screen's sections. */
export function TabScreen({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6 px-4.5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-6">
      <header className="flex flex-col gap-1.5">
        <h1 className="text-xl leading-6 font-semibold tracking-jumpa-snug text-jumpa-black">
          {title}
        </h1>
        {sub ? (
          <p className="text-xs leading-4 text-jumpa-neutral-500">{sub}</p>
        ) : null}
      </header>
      {children}
    </div>
  );
}
