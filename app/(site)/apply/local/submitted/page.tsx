import { SubmittedPage } from "@/components/forms/submitted-page";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Application sent",
  description: "Your RASTA application has been sent.",
  path: "/apply/local/submitted",
  noIndex: true,
});

export default function LocalSubmittedPage() {
  return <SubmittedPage type="local" />;
}
