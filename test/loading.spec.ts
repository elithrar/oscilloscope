import { test as networkTest } from "@playwright/test";
import { expect, sample, test, visit } from "./helpers";

// This case deliberately produces a network error in the browser console.
networkTest("a stale chunk leaves the instrument and other sections usable", async ({ page }) => {
  for (const [group, chunk, content] of [
    ["controls", "Catalogue", '[data-examples~="Button"] button'],
    ["charts", "engine", '[data-examples~="TimeseriesChart"] canvas'],
    ["type", "Highlight", "pre.shiki"],
  ] as const) {
    await visit(page);
    const hz = page.getByLabel("CH 1 frequency (Hz)", { exact: true });
    await hz.fill("210");
    await hz.blur();
    const url = new RegExp("/assets/" + chunk + "-[\\w-]+\\.js$");
    await page.route(url, (route) => route.fulfill({ status: 404 }));
    await page.evaluate((id) => (location.hash = "components/" + id), group);
    const error = page.getByRole("alert");
    await expect(error).toContainText("Reloading resets");
    await expect(page.getByRole("tab", { name: "Instrument" })).toBeVisible();
    if (group === "type") await expect(sample(page, "CodeBlock")).toBeVisible();
    if (group === "charts")
      await expect(page.getByRole("button", { name: "Find component" })).toBeVisible();
    await page.goBack();
    await expect(hz).toHaveValue("210");
    await expect(page.locator(".scope")).toBeVisible();
    await page.unroute(url);
    // React retains the rejected promise until a new document requests the current bundle.
    await page.goForward();
    await error.getByRole("button", { name: "Reload page" }).click();
    await expect(page).toHaveURL(new RegExp("#components/" + group + "$"));
    await expect(page.locator(".sheet").locator(content).first()).toBeVisible();
    await expect(page.locator(".pending")).toHaveCount(0);
    await expect(error).toHaveCount(0);
    expect((await page.pageErrors()).map((e) => e.message)).toEqual([]);
  }
});

test("delayed examples keep the linked article in place", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  for (const [path, name] of [
    ["charts", "SankeyChart"],
    ["maps", "ChoroplethMap"],
    ["type", "OscilloscopeCodeBlock"],
  ] as const) {
    const chunks = /\/assets\/(Charts|Maps|Highlight)-[\w-]+\.js$/;
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(chunks, async (route) => {
      await gate;
      await route.continue();
    });
    const target = sample(page, name);
    const positions = () =>
      page
        .locator(".sheet article")
        .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    let before;
    try {
      await page.goto("/#components/" + path + "/" + name, { waitUntil: "domcontentloaded" });
      await expect(target).toBeFocused();
      await expect(page.locator(".sheet .pending").first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      before = await positions();
    } finally {
      release();
    }
    await expect(page.locator(".pending")).toHaveCount(0);
    await expect(page.locator(path === "type" ? "pre.shiki" : "canvas").first()).toBeVisible();
    expect(await positions()).toEqual(before);
    await expect(target).toBeInViewport();
    await page.unroute(chunks);
  }
});
