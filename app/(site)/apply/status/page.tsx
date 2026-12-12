import Link from "next/link";
import { Suspense } from "react";

import { MyApplications } from "@/components/forms/my-applications";
import { Container } from "@/components/site/container";
import { PageHeader } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { applyStatusPage as page } from "@/content/apply";
import { signInPath } from "@/lib/auth/next-path";
import { getUser } from "@/lib/auth/session";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({ ...page, noIndex: true });

/** Reads the session, so it sits inside <Suspense>. */
async function Status() {
  const user = await getUser();
  if (!user) {
    return (
      <div className="rounded-lg border border-line bg-cream p-6">
        <h2 className="text-h3">Sign in to see your applications</h2>
        <p className="mt-3">Use the same email or Google account you applied with.</p>
        <Button asChild className="mt-6">
          <Link href={signInPath(page.path)}>Sign in</Link>
        </Button>
      </div>
    );
  }
  return <MyApplications showEmpty />;
}

export default function ApplyStatusPage() {
  return (
    <>
      <PageHeader path={page.path} title={page.heading} intro={page.intro} />
      <Container className="py-12 md:py-16">
        <div className="max-w-form">
          <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>
            <Status />
          </Suspense>
        </div>
      </Container>
    </>
  );
}
