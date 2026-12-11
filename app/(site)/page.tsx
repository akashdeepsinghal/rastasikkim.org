import { ApplyBand } from "@/components/site/apply-band";
import { Container } from "@/components/site/container";

export default function HomePage() {
  return (
    <>
      <Container className="py-16 md:py-24">
        <h1 className="text-h1">Sikkim is a place to build.</h1>
        <p className="mt-4 max-w-text text-ink-soft">
          RASTA is Sikkim&apos;s startup ecosystem. This site is being built.
        </p>
      </Container>
      <ApplyBand />
    </>
  );
}
