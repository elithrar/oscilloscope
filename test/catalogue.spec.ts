import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import * as Kumo from "@cloudflare/kumo";
import { contained, expect, group, sample, stubClipboard, test, visit } from "./helpers";

const registry = JSON.parse(
  readFileSync(new URL(import.meta.resolve("@cloudflare/kumo/ai/component-registry.json")), "utf8"),
);

// In addition to the documented inventory, catch components exported from the
// package root. Dialog.Title and DialogTitle, for example, are the same view.
const utilities = new Set([
  "BannerVariant",
  "ChartPalette",
  "KumoLocaleProvider",
  "LinkProvider",
  "KumoPortalProvider",
  "TooltipProvider",
  "ToastProvider",
]);
const excluded = new Set(["CloudflareLogo", "PoweredByCloudflare"]);
const exports = Object.entries(Kumo);
const views = exports
  .filter(([name, component]) => {
    if (!/^[A-Z][a-zA-Z]*$/.test(name) || utilities.has(name) || name === "SidebarRoot") return false;
    return !exports.some(
      ([parent, container]) =>
        parent !== name &&
        name.startsWith(parent) &&
        Object(container)[name.slice(parent.length)] === component,
    );
  })
  .map(([name]) => name);
const required = new Set(
  [
    ...Object.keys(registry.components),
    ...views,
    "CodeHighlighted",
    "CodeBlock",
    "OscilloscopeCodeBlock",
    "OscilloscopeDialog",
    "OscilloscopeAboutDialog",
    "OscilloscopeWaveform",
  ].filter((name) => !excluded.has(name)),
);

async function openCatalogue(page: Page) {
  await visit(page, "controls");
  const links = page.locator("nav[aria-label='Component groups'] a");
  await expect(links.first()).toBeAttached();
  return links.evaluateAll((items) =>
    items.map((link) => link.getAttribute("href")?.split("/").at(-1) ?? ""),
  );
}

test("the catalogue covers Kumo’s registry and exports, including the range picker replacement", async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 772 });
  const groups = await openCatalogue(page);
  const seen = new Set<string>();
  for (const id of groups) {
    await group(page, id);
    if (id === "charts" || id === "maps")
      await expect(page.locator(".sheet canvas").first()).toBeVisible();
    if (id === "type") {
      await expect(page.locator("pre.shiki")).toBeVisible();
    }
    if (id === "data") await expect(page.locator("[data-node-id]").first()).toBeVisible();
    await contained(page);
    for (const article of await page.locator("article[data-examples]").all()) {
      await expect(article.locator(":scope > :not(h2)").first()).toBeVisible();
      const names = (await article.getAttribute("data-examples"))?.split(" ") ?? [];
      for (const name of names) seen.add(name);
    }
    const round = await page
      .locator("article :is([data-kumo-component],.kumo-input-placeholder,[data-surface-color])")
      .evaluateAll((els) =>
        els
          .filter(
            (el) =>
              el.getBoundingClientRect().width > 0 && getComputedStyle(el).borderTopLeftRadius !== "0px",
          )
          .map((el) => el.getAttribute("data-kumo-component")),
      );
    expect.soft(round, id).toEqual([]);
  }
  expect([...required].filter((name) => !seen.has(name))).toEqual([]);
  expect([...seen].filter((name) => !required.has(name))).toEqual([]);
});

test("copying the visible channel keeps its ID in the button name", async ({ page }) => {
  await visit(page, "type/InlineCopyText");
  await stubClipboard(page);
  const copy = sample(page, "InlineCopyText").getByRole("button", { name: /CH-01-200/ });
  await expect(copy).toHaveText("CH-01-200");
  await copy.click();
  await expect(page.locator("body")).toHaveAttribute("data-copied", "CH-01-200");
  await expect(copy).toHaveAccessibleName(/CH-01-200 copied/);
});

test("the theme applies in the command portal and routes to an individual example", async ({
  page,
  isMobile,
  hasTouch,
}) => {
  await visit(page, "controls");
  if (isMobile) await page.getByRole("button", { name: "Find component" }).click();
  else await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog");
  const search = palette.getByRole("combobox");
  await expect(search).toBeFocused();
  await expect(search).toHaveCSS("font-size", hasTouch ? "16px" : "12px");
  const bounds = await palette.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { left: rect.left, right: window.innerWidth - rect.right };
  });
  expect(bounds.left).toBeGreaterThanOrEqual(0);
  expect(bounds.right).toBeGreaterThanOrEqual(0);
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(audit.violations.map((v) => v.id)).toEqual([]);
  await search.fill("unavailable");
  await expect(palette.getByText("No matching component")).toBeVisible();
  await search.fill("taginput");
  const selected = palette.getByRole("option");
  await expect(selected).toHaveCSS("background-color", "rgb(22, 63, 198)");
  await expect(selected).toHaveCSS("font-family", /Fira Mono/);
  await contained(page);
  await search.press("Enter");
  await expect(page).toHaveURL(/#components\/inputs\/TagInput$/);
  await expect(sample(page, "TagInput")).toBeInViewport();
  await expect(sample(page, "TagInput")).toBeFocused();
  await expect(palette).toHaveCount(0);
  // Selecting the same result again doesn't dispatch another hashchange.
  await page.getByRole("button", { name: "Find component" }).click();
  await search.fill("taginput");
  await search.press("Enter");
  await expect(palette).toHaveCount(0);
  await expect(sample(page, "TagInput").and(page.locator(":focus-within"))).toBeInViewport();
});

test("cancelling Find returns focus to its button or shortcut origin", async ({ page }) => {
  await visit(page, "controls");
  const find = page.getByRole("button", { name: "Find component" });
  const origin = sample(page, "Button").getByRole("button", { name: "Hold" });
  const search = page.getByRole("dialog").getByRole("combobox");
  for (const opener of [find, origin]) {
    await opener.press(opener === find ? "Enter" : "Control+k");
    await expect(search).toBeFocused();
    await search.press("Escape");
    await expect(opener).toBeFocused();
  }
});

test("switching groups works with desktop links and the phone selector", async ({ page, isMobile }) => {
  await visit(page, "controls");
  const nav = page.getByRole("navigation", { name: "Component groups" });
  const selector = page.getByRole("combobox", { name: "Component group" });
  if (isMobile) {
    await expect(nav).toBeHidden();
    await selector.click();
    await page.getByRole("option", { name: "Feedback" }).click();
  } else {
    await expect(selector).toBeHidden();
    await nav.getByText("Feedback").click();
  }
  await expect(sample(page, "Meter")).toBeVisible();
  await page.goBack();
  await expect(sample(page, "Button")).toBeVisible();
});

test("light and dark text, interactive controls and scroll regions", async ({ page }) => {
  test.setTimeout(180000);
  const groups = await openCatalogue(page);
  for (const dark of [false, true]) {
    if (dark) await page.getByRole("button", { name: "Dark mode" }).click();
    await page.getByRole("tab", { name: "Instrument" }).click();
    await expect(page.locator(".scope")).toBeVisible();
    for (const id of ["instrument", ...groups]) {
      if (id !== "instrument") await group(page, id);
      if (id === "type") await expect(page.locator("pre.shiki")).toBeVisible();
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      const violations = results.violations.flatMap((v) =>
        v.nodes.map((n) => ({ id: v.id, html: n.html.slice(0, 180), reason: n.failureSummary })),
      );
      expect.soft(violations, id + " / " + (dark ? "dark" : "light")).toEqual([]);
    }
  }
});
