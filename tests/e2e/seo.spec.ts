import { expect, test } from "@playwright/test";

import { publicRoutes } from "../../content/routes";

// SEO and AEO checks run once, on the desktop project.
test.describe("search and answer engines", () => {
  test.skip(({ isMobile }) => isMobile, "runs once");

  async function jsonLdTypes(page: import("@playwright/test").Page): Promise<string[]> {
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    return blocks.map((text) => (JSON.parse(text) as { "@type": string })["@type"]);
  }

  test("every public page has an OG image, and inner pages have breadcrumbs", async ({ page }) => {
    for (const route of publicRoutes) {
      await page.goto(route.path);
      await expect(page.locator('meta[property="og:image"]').first(), route.path).toHaveAttribute(
        "content",
        /opengraph-image/,
      );
      const types = await jsonLdTypes(page);
      if (route.path === "/")
        expect(types).toEqual(expect.arrayContaining(["Organization", "WebSite"]));
      else expect(types, route.path).toContain("BreadcrumbList");
      for (const text of await page
        .locator('script[type="application/ld+json"]')
        .allTextContents()) {
        expect(text, route.path).not.toContain("[TBC");
      }
    }
  });

  test("the FAQ, Rey and About pages carry their own structured data", async ({ page }) => {
    await page.goto("/faq");
    expect(await jsonLdTypes(page)).toContain("FAQPage");
    await page.goto("/rey");
    expect(await jsonLdTypes(page)).toContain("Place");
    await page.goto("/about");
    expect(await jsonLdTypes(page)).toContain("Organization");
  });

  test("sitemap.xml lists the indexable pages only", async ({ request }) => {
    const body = await (await request.get("/sitemap.xml")).text();
    for (const route of publicRoutes) {
      const loc = new RegExp(`<loc>[^<]*${route.path === "/" ? "/" : route.path}</loc>`);
      if (route.indexable) expect(body).toMatch(loc);
    }
    expect(body).not.toContain("/apply/status");
  });

  test("robots.txt keeps this non-production build out of search", async ({ request }) => {
    const body = await (await request.get("/robots.txt")).text();
    expect(body).toMatch(/Disallow: \/\s*$/m);
  });

  test("llms.txt states the confirmed facts only", async ({ request }) => {
    const response = await request.get("/llms.txt");
    expect(response.headers()["content-type"]).toContain("text/plain");
    const body = await response.text();
    expect(body).toContain("## At a glance");
    expect(body).toContain("Run by: the District Administration, Gangtok, with Sarvahitey");
    expect(body).not.toContain("[TBC");
  });

  test("icons and OG images are served as PNG", async ({ request }) => {
    for (const path of ["/icon.png", "/apple-icon.png", "/opengraph-image"]) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      expect(response.headers()["content-type"], path).toBe("image/png");
    }
  });

  test("pages send basic security headers", async ({ request }) => {
    const headers = (await request.get("/")).headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  });
});
