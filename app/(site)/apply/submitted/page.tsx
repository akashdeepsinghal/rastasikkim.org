import { SubmittedPage } from "@/components/forms/submitted-page";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Application sent",
  description: "Your RASTA application has been sent.",
  path: "/apply/submitted",
  noIndex: true,
});

export default function SubmittedApplicationPage() {
  return <SubmittedPage type="local" />;
}
