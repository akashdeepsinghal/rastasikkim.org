import { Rich } from "@/components/site/rich";
import { CopyList, Prose, Section } from "@/components/site/section";
import type { Copy } from "@/content/copy";
import type { CopySection } from "@/content/pages";
import { cn } from "@/lib/utils";

/** Content pages: one section holding rows of heading (left) and content (right). */
export function Rows({
  children,
  tone,
  className,
}: {
  children: React.ReactNode;
  tone?: "paper" | "cream";
  className?: string;
}) {
  return (
    <Section tone={tone} className={cn("py-0 md:py-0 lg:py-0", className)}>
      <div className="py-8 md:py-16">{children}</div>
    </Section>
  );
}

export function Row({
  id,
  heading,
  children,
}: {
  id?: string;
  heading: Copy;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="grid scroll-mt-24 gap-6 border-t border-line py-10 first:border-t-0 md:py-12 lg:scroll-mt-40 lg:grid-cols-12"
    >
      <h2 className="text-h3 lg:col-span-4">
        <Rich copy={heading} />
      </h2>
      <div className="lg:col-span-8">{children}</div>
    </section>
  );
}

export function CopyRow({
  section,
  children,
}: {
  section: CopySection;
  children?: React.ReactNode;
}) {
  return (
    <Row id={section.id} heading={section.heading}>
      {section.paragraphs ? <Prose paragraphs={section.paragraphs} /> : null}
      {section.items ? (
        <CopyList items={section.items} className={cn(section.paragraphs && "mt-6")} />
      ) : null}
      {children}
    </Row>
  );
}

/** A short definition list: the residency at a glance, RASTA at a glance. */
export function GlanceList({ rows }: { rows: readonly { label: string; value: Copy }[] }) {
  return (
    <dl className="divide-y divide-line border-y border-line">
      {rows.map((row) => (
        <div key={row.label} className="grid gap-1 py-4 sm:grid-cols-3 sm:gap-6">
          <dt className="font-medium text-ink">{row.label}</dt>
          <dd className="text-ink-soft sm:col-span-2">
            <Rich copy={row.value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
