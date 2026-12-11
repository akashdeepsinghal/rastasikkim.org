import { Community } from "@/components/home/community";
import { Build, Grow } from "@/components/home/door-sections";
import { Doors } from "@/components/home/doors";
import { Hero } from "@/components/home/hero";
import { Loop } from "@/components/home/loop";
import { NomadSikkim } from "@/components/home/nomad-sikkim";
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
      "RASTA is Sikkim's startup ecosystem: founders from Sikkim grow their businesses, and founders from across India and the world build in Rey, India's first startup village.",
    path: "/",
  }),
  title: { absolute: "RASTA: Sikkim is a place to build" },
};

/** The homepage: hero, Nomad Sikkim, the two paths, the loop, the story, community, questions, apply. */
export default function HomePage() {
  const faq = faqSchema(homeFaq);
  return (
    <>
      <JsonLd data={organizationSchema()} />
      <JsonLd data={websiteSchema()} />
      {faq ? <JsonLd data={faq} /> : null}
      <Hero />
      <NomadSikkim />
      <Doors />
      <Grow />
      <Build />
      <Loop />
      <Story />
      <Community />
      <Questions />
      <ApplyBand />
    </>
  );
}
