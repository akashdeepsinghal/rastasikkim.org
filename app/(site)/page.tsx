import { Community } from "@/components/home/community";
import { Build, Grow, Host } from "@/components/home/door-sections";
import { Doors } from "@/components/home/doors";
import { Hero } from "@/components/home/hero";
import { Loop } from "@/components/home/loop";
import { Questions } from "@/components/home/questions";
import { Story } from "@/components/home/story";
import { ApplyBand } from "@/components/site/apply-band";
import { pageMetadata } from "@/lib/seo/metadata";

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
  return (
    <>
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
