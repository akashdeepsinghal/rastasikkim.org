import { Container } from "@/components/site/container";

/** Jump links to a long page's sections (plan section F, /residency). Sticky on wide screens. */
export function InPageNav({ links }: { links: readonly { id: string; label: string }[] }) {
  return (
    <nav
      aria-label="On this page"
      className="border-b border-line bg-paper lg:sticky lg:top-20 lg:z-30"
    >
      <Container>
        <ul className="flex gap-x-6 gap-y-1 overflow-x-auto py-2 max-lg:flex-wrap">
          {links.map((link) => (
            <li key={link.id} className="shrink-0">
              <a
                href={`#${link.id}`}
                className="inline-flex min-h-11 items-center text-small font-medium text-ink transition-colors duration-150 hover:text-teal"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </Container>
    </nav>
  );
}
