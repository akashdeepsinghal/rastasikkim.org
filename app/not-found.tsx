import Link from "next/link";

import { Container } from "@/components/site/container";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { SkipLink } from "@/components/site/skip-link";

export default function NotFound() {
  return (
    <>
      <SkipLink />
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Container className="py-16 md:py-24">
          <h1 className="text-h1">Page not found.</h1>
          <p className="mt-4 max-w-text text-ink-soft">
            The page you asked for does not exist or has moved.{" "}
            <Link href="/" className="text-teal underline underline-offset-4">
              Go to the home page
            </Link>
            .
          </p>
        </Container>
      </main>
      <Footer />
    </>
  );
}
