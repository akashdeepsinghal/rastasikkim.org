import { factUrl } from "@/content/facts";
import { socialLinks, type SocialLink } from "@/content/site";
import { cn } from "@/lib/utils";

/** The official LinkedIn "in" mark and Instagram glyph, one colour (both brands allow this). */
function SocialIcon({ icon }: { icon: SocialLink["icon"] }) {
  if (icon === "linkedin") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden focusable="false" className="size-6" fill="currentColor">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      focusable="false"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <rect x="2" y="2" width="20" height="20" rx="5.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="17.6" cy="6.4" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** RASTA's own social accounts. A link appears only once its URL is a confirmed fact. */
export function SocialLinks({ className }: { className?: string }) {
  const links = socialLinks.flatMap((link) => {
    const href = factUrl(link.urlFact);
    return href ? [{ ...link, href }] : [];
  });
  if (links.length === 0) return null;
  return (
    <ul aria-label="RASTA on social media" className={cn("-ml-2.5 flex gap-1", className)}>
      {links.map((link) => (
        <li key={link.icon}>
          <a
            href={link.href}
            rel="noopener"
            target="_blank"
            className="inline-flex size-11 items-center justify-center rounded-lg text-ink transition-colors duration-150 hover:text-teal"
          >
            <SocialIcon icon={link.icon} />
            <span className="sr-only">RASTA on {link.label} (opens in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
