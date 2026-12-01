import { ArrowUpRightIcon } from "@/components/ui/icons/arrow-up-right";

/** Opens the public explorer, where anyone can check what the chain recorded. */
export function ExplorerLink({
  href,
  label = "View on explorer",
}: {
  href: string;
  label?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="tap inline-flex items-center gap-1 text-xs leading-4 font-semibold text-jumpa-primary-600 hover:text-jumpa-primary-700"
    >
      {label}
      <ArrowUpRightIcon className="size-3.5" />
    </a>
  );
}

/** The link as the last line of a card. */
export function CardFooterLink({ href }: { href: string }) {
  return (
    <div className="flex justify-end px-2.5 pt-0.5">
      <ExplorerLink href={href} />
    </div>
  );
}
