import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Container } from "@/components/site/container";
import { PageHeader } from "@/components/site/section";
import { safeNextPath } from "@/lib/auth/next-path";
import { getUser } from "@/lib/auth/session";
import { pageMetadata } from "@/lib/seo/metadata";

import { SignInForm } from "./sign-in-form";

export const metadata = pageMetadata({
  title: "Sign in",
  description:
    "Sign in to RASTA with a code sent to your email to start or continue an application.",
  path: "/sign-in",
  noIndex: true,
});

const notices: Record<string, string> = {
  link: "That sign-in button has expired or was already used. Ask for a new code below.",
};

async function SignInPanel({
  searchParams,
}: {
  searchParams: PageProps<"/sign-in">["searchParams"];
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await getUser()) redirect(next);
  const error = typeof params.error === "string" ? params.error : "";
  return <SignInForm next={next} notice={notices[error] ?? null} />;
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <>
      <PageHeader
        path="/sign-in"
        title="Sign in"
        intro="Sign in with a code sent to your email to start or continue an application."
      />
      <Container className="py-12 md:py-16">
        <div className="max-w-form">
          <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>
            <SignInPanel searchParams={searchParams} />
          </Suspense>
        </div>
      </Container>
    </>
  );
}
