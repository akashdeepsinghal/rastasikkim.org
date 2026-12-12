import { SubmittedPage } from "@/components/forms/submitted-page";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Application sent",
  description: "Your RASTA residency application has been sent.",
  path: "/apply/residency/submitted",
  noIndex: true,
});

export default function ResidencySubmittedPage() {
  return <SubmittedPage type="residency" />;
}
