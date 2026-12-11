import { Rich } from "@/components/site/rich";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { FaqItem } from "@/content/faq";

/**
 * Collapsed answers. Each item has a stable id so /faq#id links work. Questions render
 * as h3 (the Radix accordion header), under an h2 section or group title.
 */
export function FaqList({ items }: { items: readonly FaqItem[] }) {
  return (
    <Accordion type="multiple" className="max-w-text">
      {items.map((item) => (
        <AccordionItem key={item.id} value={item.id} id={item.id} className="scroll-mt-24">
          <AccordionTrigger>{item.question}</AccordionTrigger>
          <AccordionContent>
            <p>
              <Rich copy={item.answer} />
            </p>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
