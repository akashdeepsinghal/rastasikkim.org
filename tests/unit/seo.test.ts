import { afterEach, describe, expect, it, vi } from "vitest";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { c, fact } from "@/content/copy";
import { faqGroups } from "@/content/faq";
import { breadcrumbTrail, publicRoutes } from "@/content/routes";
import {
  breadcrumbSchema,
  faqSchema,
  organizationSchema,
  reyPlaceSchema,
  websiteSchema,
} from "@/lib/seo/schema";

const json = (value: unknown) => JSON.stringify(value);

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("breadcrumbs", () => {
  it("runs from home through each parent page", () => {
    expect(breadcrumbTrail("/apply/status").map((r) => r.title)).toEqual([
      "Home",
      "Apply",
      "Application status",
    ]);
    expect(breadcrumbTrail("/rey").map((r) => r.path)).toEqual(["/", "/rey"]);
  });

  it("has no BreadcrumbList on the home page", () => {
    expect(breadcrumbSchema("/")).toBeNull();
  });

  it("numbers the list and uses absolute URLs", () => {
    const schema = breadcrumbSchema("/faq") as {
      itemListElement: { position: number; item: string }[];
    };
    expect(schema.itemListElement.map((i) => i.position)).toEqual([1, 2]);
    for (const item of schema.itemListElement) expect(item.item).toMatch(/^https?:\/\//);
  });
});

describe("structured data", () => {
  it("never writes an unconfirmed fact", () => {
    const all = [
      organizationSchema(),
      websiteSchema(),
      reyPlaceSchema(),
      faqSchema(faqGroups.flatMap((g) => g.items)),
      ...publicRoutes.map((r) => breadcrumbSchema(r.path)),
    ];
    expect(json(all)).not.toContain("[TBC");
  });

  it("states the confirmed facts", () => {
    expect(organizationSchema()).toMatchObject({
      "@type": "Organization",
      name: "RASTA",
      alternateName: "Reach, Advise, Support, Train, Accelerate",
      parentOrganization: { name: "Sarvahitey", url: "https://sarvahitey.org/" },
      sameAs: [
        "https://www.linkedin.com/company/rasta-sikkim",
        "https://www.instagram.com/rasta.sikkim/",
      ],
    });
    expect(json(reyPlaceSchema())).toContain("about 20 km from Gangtok");
  });

  it("includes confirmed contact details and leaves unconfirmed ones out", () => {
    expect(organizationSchema()).toMatchObject({ email: "rastasikkim@gmail.com" });
    expect(reyPlaceSchema().hasMap).toBeUndefined();
    expect(reyPlaceSchema().amenityFeature).toBeUndefined();
  });

  it("marks up only the questions that have a final answer", () => {
    const items = faqGroups.flatMap((g) => g.items);
    // An answer that still depends on an unconfirmed fact stays out of the markup.
    const open = {
      id: "open",
      question: "How long does selection take?",
      answer: c`${fact("decisionTimeline")}.`,
    };
    const schema = faqSchema([...items, open]) as { mainEntity: { name: string }[] };
    const marked = schema.mainEntity.map((q) => q.name);
    expect(marked).toContain("Can I apply from outside India?");
    expect(marked).toContain("When will I hear back?");
    expect(marked).not.toContain(open.question);
    expect(marked).toHaveLength(items.length);
  });
});

describe("robots.txt", () => {
  it("keeps previews and local builds out of search engines", () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
  });

  it("opens production, except private areas, and points to the sitemap", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    const result = robots();
    expect(result.rules).toMatchObject({
      allow: "/",
      disallow: expect.arrayContaining(["/admin", "/apply/status"]),
    });
    expect(result.sitemap).toMatch(/\/sitemap\.xml$/);
  });
});

describe("sitemap.xml", () => {
  it("lists every indexable route once, as an absolute URL", () => {
    const urls = sitemap().map((entry) => new URL(entry.url).pathname);
    expect(urls).toEqual(publicRoutes.filter((r) => r.indexable).map((r) => r.path));
    expect(urls).not.toContain("/apply/status");
  });
});

describe("canonical origin", () => {
  it("defaults to https://www.rastasikkim.org", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", undefined as unknown as string);
    vi.resetModules();
    const site = await import("@/lib/seo/site");
    expect(site.siteUrl).toBe("https://www.rastasikkim.org");
    expect(site.absoluteUrl("/rey")).toBe("https://www.rastasikkim.org/rey");
  });
});
