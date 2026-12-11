import { Community } from "@/components/home/community";
import { Build, Grow, Host } from "@/components/home/door-sections";
import { Doors } from "@/components/home/doors";
import { Hero } from "@/components/home/hero";
import { Loop } from "@/components/home/loop";
import { Questions } from "@/components/home/questions";
import { Story } from "@/components/home/story";
import { JsonLd } from "@/components/seo/json-ld";
import { ApplyBand } from "@/components/site/apply-band";
import { homeFaq } from "@/content/faq";
import { pageMetadata } from "@/lib/seo/metadata";
import { faqSchema, organizationSchema, websiteSchema } from "@/lib/seo/schema";

export const metadata = {
  ...pageMetadata({
    title: "RASTA: Sikkim is a place to build",
    description:
      "RASTA is Sikkim's startup ecosystem: grow your business in Gangtok, build your startup in Rey, or host the founders who come to build there.",
    path: "/",
  }),
  title: { absolute: "RASTA: Sikkim is a place to build" },
};

/** The ten homepage sections (plan section E). */
export default function HomePage() {
  const faq = faqSchema(homeFaq);
  return (
    <>
      <JsonLd data={organizationSchema()} />
      <JsonLd data={websiteSchema()} />
      {faq ? <JsonLd data={faq} /> : null}
      <Hero />
      <Doors />
      <Grow />
      <Build />
      <Host />
      <Loop />
      <Story />
      <Community />
      <Questions />
      <ApplyBand />
    </>
  );
}
