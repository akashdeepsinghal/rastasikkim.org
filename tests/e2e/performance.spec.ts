import { expect, test } from "@playwright/test";

// CLAUDE.md performance budget: LCP under 2.5s on mobile, CLS under 0.1.
// Measured with roughly Lighthouse's mobile profile: slow 4G and a 4x slower CPU.
const pages = ["/", "/local-founders", "/residency", "/homestays"];

test.describe("performance budget", () => {
  test.skip(({ isMobile }) => !isMobile, "measured on the mobile profile");

  for (const path of pages) {
    test(`${path} stays within the LCP and CLS budget`, async ({ page, context }) => {
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 150,
        downloadThroughput: (1.6 * 1024 * 1024) / 8,
        uploadThroughput: (750 * 1024) / 8,
      });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

      await page.addInitScript(() => {
        const w = window as unknown as { __lcp: number; __cls: number };
        w.__lcp = 0;
        w.__cls = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) w.__lcp = entry.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as (PerformanceEntry & {
            value: number;
            hadRecentInput: boolean;
          })[]) {
            if (!entry.hadRecentInput) w.__cls += entry.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });

      await page.goto(path, { waitUntil: "load" });
      await page.waitForTimeout(1500);
      // Scroll through the page so shifts below the fold count too.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
      });
      await page.waitForTimeout(300);

      const { lcp, cls } = await page.evaluate(() => {
        const w = window as unknown as { __lcp: number; __cls: number };
        return { lcp: w.__lcp, cls: w.__cls };
      });
      expect(lcp, "Largest Contentful Paint (ms)").toBeGreaterThan(0);
      expect(lcp, "Largest Contentful Paint (ms)").toBeLessThan(2500);
      expect(cls, "Cumulative Layout Shift").toBeLessThan(0.1);
    });
  }
});
