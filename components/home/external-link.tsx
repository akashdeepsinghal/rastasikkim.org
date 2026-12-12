import { factUrl, type TextFactKey } from "@/content/facts";
import { cn } from "@/lib/utils";

/** A link to another site whose URL is a confirmed fact. Renders nothing until then. */
export function ExternalLink({
  urlFact,
  children,
  className,
}: {
  urlFact: TextFactKey;
  children: React.ReactNode;
  className?: string;
}) {
  const href = factUrl(urlFact);
  if (!href) return null;
  return (
    <a
      href={href}
      rel="noopener"
      target="_blank"
      className={cn(
        "inline-flex min-h-11 items-center gap-2 font-medium text-teal underline-offset-4 hover:underline",
        className,
      )}
    >
      {children} <span aria-hidden>↗</span>
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
