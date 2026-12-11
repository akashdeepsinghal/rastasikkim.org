// Copy that can embed facts. Content files build it with the `c` tag, for example
//   c`Live and work in Rey, ${fact("reyDistance")}, with other founders.`
// and components render it with <Rich>, which resolves each fact (or a TBC marker).
// Type-only import: content files stay free of the server-only facts module.
import type { ListFactKey, TextFactKey } from "@/content/facts";

export type Segment =
  string | { fact: TextFactKey } | { count: ListFactKey } | { list: ListFactKey };

export type Copy = string | readonly Segment[];

/** A text fact, rendered as its value or a TBC marker. */
export const fact = (key: TextFactKey): Segment => ({ fact: key });
/** The size of a list fact, as a word ("seven"). */
export const count = (key: ListFactKey): Segment => ({ count: key });
/** A list fact joined into a sentence ("a, b and c"). */
export const listOf = (key: ListFactKey): Segment => ({ list: key });

export function c(strings: TemplateStringsArray, ...values: Segment[]): readonly Segment[] {
  const out: Segment[] = [];
  strings.forEach((text, i) => {
    if (text) out.push(text);
    const value = values[i];
    if (value !== undefined) out.push(value);
  });
  return out;
}

export type Cta = { label: string; href: string };
