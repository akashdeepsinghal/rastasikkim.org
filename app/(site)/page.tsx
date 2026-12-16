import { Desks } from "@/components/home/desks";
import { FinalCta } from "@/components/home/final-cta";
import { Founders } from "@/components/home/founders";
import { GrowthTracks } from "@/components/home/growth-tracks";
import { Hero } from "@/components/home/hero";
import { Motion } from "@/components/home/motion";
import { OneFamily } from "@/components/home/one-family";
import { Programme } from "@/components/home/programme";
import { Questions } from "@/components/home/questions";
import { Rey } from "@/components/home/rey";
import { Story } from "@/components/home/story";
import { Partners } from "@/components/home/partners";
import { Timeline } from "@/components/home/timeline";
import { JsonLd } from "@/components/seo/json-ld";
import { homeFaq } from "@/content/faq";
import { pageMetadata } from "@/lib/seo/metadata";
import { faqSchema, organizationSchema, websiteSchema } from "@/lib/seo/schema";

const TITLE = "RASTA | A Founder-First Acceleration Programme in Sikkim";

export const metadata = {
  ...pageMetadata({
    title: TITLE,
    description:
      "By founders, for founders. RASTA helps entrepreneurs and businesses in Sikkim grow through mentorship, practical support, workshops and market connections.",
    path: "/",
  }),
  title: { absolute: TITLE },
};

/**
 * The homepage (refocus brief, 12 Dec 2026): one programme for founders and businesses
 * in Sikkim, one application. Rey is one section of the story, not a second programme.
 */
export default function HomePage() {
  const faq = faqSchema(homeFaq);
  return (
    <>
      <JsonLd data={organizationSchema()} />
      <JsonLd data={websiteSchema()} />
      {faq ? <JsonLd data={faq} /> : null}
      <Hero />
      <Founders />
      <OneFamily />
      <Programme />
      <GrowthTracks />
      <Desks />
      <Timeline />
      <Motion />
      <Story />
      <Rey />
      <Partners />
      <Questions />
      <FinalCta />
    </>
  );
}
