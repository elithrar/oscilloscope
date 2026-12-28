import { expect, group, sample, test, visit } from "./helpers";

test("numbered code fits a phone and keeps the keyboard focus on the content", async ({
  page,
  hasTouch,
}) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await visit(page, "type/CodeHighlighted");
  const example = sample(page, "CodeHighlighted");
  const pre = example.locator("pre.shiki");
  await expect(pre).toBeVisible();
  await expect(example).toBeFocused();
  await expect(example).toHaveCSS("outline-style", "none");
  const layout = await example.evaluate((el) => {
    const text = (node: Element) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getBoundingClientRect();
    };
    const gutter = el.querySelector(".kumo-line-numbers")!;
    const code = el.querySelector("pre.shiki")!;
    const number = text(gutter.lastElementChild!);
    const line = text(code.querySelector(".line:last-child")!);
    return {
      inset: Math.round(number.left - gutter.getBoundingClientRect().left),
      gap: Math.round(line.left - number.right),
      offset: Math.round(Math.abs(number.top - line.top)),
      overflow: code.scrollWidth - code.clientWidth,
    };
  });
  expect(layout).toEqual({ inset: 10, gap: 8, offset: 0, overflow: 0 });
  if (hasTouch) await expect(example.locator(".source > .absolute")).toHaveCSS("opacity", "1");
  await example.getByRole("link").press("Tab");
  await expect(pre).toBeFocused();
  await expect(pre).toHaveCSS("outline-style", "solid");
});

test("a single date can be selected without clipping the enlarged calendar", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await visit(page, "pickers");
  await page.addStyleTag({ content: "html { font-size: 150% }" });
  const calendar = sample(page, "DatePicker").locator(".rdp-root");
  await calendar.locator('[data-day="2026-12-11"] button').click();
  await expect(calendar.locator("[data-selected] button")).toHaveText("11");
  await expect(calendar).toBeVisible();
  expect(await calendar.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});

test("chart and map labels stay readable inside the display", async ({ page }) => {
  await visit(page, "charts");
  await test.step("Series readout and stable legend controls", async () => {
    const series = sample(page, "TimeseriesChart").locator("canvas");
    await series.hover();
    const readout = page.locator(".bg-kumo-base.shadow-md[data-mode]");
    await expect(readout).toContainText(/\d+ s/);
    await expect(readout).toHaveCSS("background-color", "rgb(16, 44, 160)");
    const legend = sample(page, "ChartLegend");
    await legend.getByRole("button", { name: /CH 1/ }).press("Enter");
    await expect(legend.getByRole("button", { name: /CH 1/ })).toContainText("Off");
    await legend.getByRole("button", { name: /Show all/ }).click();
    await expect(legend.getByRole("button", { name: /CH 1/ })).toContainText("3.2 V");
    const all = legend.getByRole("button", { name: /Hide all|Show all/ });
    const position = await all.boundingBox();
    await all.click();
    await expect(legend.getByRole("status")).toHaveText("All channels off");
    expect(await all.boundingBox()).toEqual(position);
    await all.click();
    await expect(series).toBeVisible();
  });
  await test.step("Map tooltip", async () => {
    await group(page, "maps");
    const regions = sample(page, "ChoroplethMap");
    const canvas = regions.locator("canvas");
    await expect(canvas).toBeVisible();
    await canvas.scrollIntoViewIfNeeded();
    // A point in Africa, away from any country border or coastline.
    const rect = await canvas.boundingBox();
    if (!rect) throw new Error("Missing map area");
    await canvas.hover({ position: { x: rect.width * 0.57, y: rect.height * 0.49 } });
    const hint = regions.locator(".osc-chart-tooltip");
    await expect(hint).toBeVisible();
    await expect(hint).toHaveCSS("background-color", "rgb(16, 44, 160)");
    await expect(hint).toHaveCSS("color", "rgb(255, 255, 255)");
    await expect(hint).toHaveCSS("border-radius", "0px");
  });
});

test("each chart keeps its own colors and fills its display after theme and size changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 812 });
  await visit(page, "charts");
  const charts = sample(page, "Chart").locator(".osc-display");
  await expect(charts).toHaveCount(2);
  await expect(charts.last().locator("canvas")).toBeVisible();
  for (const [mode, width] of [
    ["Dark mode", 375],
    ["Light mode", 1200],
  ] as const) {
    const initial = await charts.first().evaluate((el) => el.clientWidth);
    await page.getByRole("button", { name: mode }).click();
    await page.setViewportSize({ width, height: 812 });
    await expect.poll(() => charts.first().evaluate((el) => el.clientWidth)).not.toBe(initial);
    await expect
      .poll(() =>
        charts.evaluateAll((els) =>
          els.map((el) => {
            const canvas = el.querySelector("canvas");
            if (!canvas || Math.abs(el.clientWidth - canvas.clientWidth) > 1) return "resizing";
            // The frame can look correct even if the canvas painted the wrong palette.
            const ctx = canvas.getContext("2d")!;
            const pixel = ctx.getImageData(0, 0, 1, 1).data;
            return [getComputedStyle(el).backgroundColor, ...pixel];
          }),
        ),
      )
      .toEqual([
        ["rgb(0, 0, 0)", 0, 0, 0, 255],
        ["rgb(196, 24, 33)", 196, 24, 33, 255],
      ]);
  }
  const green = charts.first();
  await green.locator("canvas").hover();
  const tooltip = green.locator(".osc-chart-tooltip");
  await expect(tooltip).toContainText(/CH 1.* V/);
  await expect(tooltip).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(tooltip).toHaveCSS("color", "rgb(100, 255, 145)");

  await page.setViewportSize({ width: 768, height: 900 });
  await page.addStyleTag({ content: "html { font-size: 150% }" });
  const keys = sample(page, "ChartLegend").locator(".chart-legend");
  expect(await keys.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test("globe markers keep their reading after activation without moving the map", async ({
  page,
  hasTouch,
}) => {
  await visit(page, "maps");
  if (hasTouch) {
    await page.setViewportSize({ width: 320, height: 812 });
    await page.addStyleTag({ content: "html { font-size: 150% }" });
  }
  const globe = sample(page, "GlobeMap");
  const marker = globe.getByRole("button", { name: /São Paulo/ });
  await expect(marker).toBeVisible();
  const reading = globe.locator("output");
  await expect(reading).toHaveText("7 stations 251 samples");
  await expect(globe.getByRole("listitem")).toHaveCount(7);
  const position = await globe.boundingBox();
  if (hasTouch) await marker.tap();
  else await marker.press("Enter");
  await expect(reading).toHaveText("São Paulo 24 samples");
  expect(await globe.boundingBox()).toEqual(position);
  await globe.getByRole("group", { name: "Interactive globe map" }).press("ArrowRight");
  await expect(reading).toHaveText("7 stations 251 samples");
});

test("button sizes, reduced motion and system colors", async ({ page, browserName, hasTouch }) => {
  await visit(page, "controls");
  const sizes = sample(page, "RefreshButton").getByRole("button");
  const heights = await sizes.evaluateAll((buttons) =>
    buttons.slice(0, 4).map((b) => b.getBoundingClientRect().height),
  );
  expect(heights).toEqual(hasTouch ? [30, 34, 38, 44] : [23, 26, 32, 38]);
  await expect(page.getByRole("tab", { name: "Instrument" })).toHaveCSS("height", heights[1] + "px");
  await group(page, "feedback");
  const spinner = sample(page, "Loader").locator("svg[role=status] circle").first();
  await expect(spinner).toHaveCSS("transform", "none");
  const shimmer = sample(page, "SkeletonLine").locator(".skeleton-line").first();
  expect(await shimmer.evaluate((el) => getComputedStyle(el, "::after").animationName)).toBe("none");
  if (browserName !== "chromium") return;
  // Fixed SVG plots opt in to forced-color protection. Neighboring icons must
  // still use the system palette, just like SVGs outside the display.
  await page.evaluate(() =>
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div class="osc-display"><svg class="osc-plot"></svg><svg class="icon"></svg></div><svg class="outside"></svg>',
    ),
  );
  const plot = page.locator("svg.osc-plot");
  await expect(plot).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.emulateMedia({ forcedColors: "active" });
  await test.step("Fixed plots and icons in forced colors", async () => {
    await expect(plot).toHaveCSS("background-color", "rgb(20, 61, 205)");
    await expect(plot).toHaveCSS("forced-color-adjust", "none");
    const outside = await page
      .locator("svg.outside")
      .evaluate((svg) => getComputedStyle(svg).forcedColorAdjust);
    await expect(page.locator("svg.icon")).toHaveCSS("forced-color-adjust", outside);
  });
  await test.step("High-contrast controls", async () => {
    await group(page, "controls");
    const track = sample(page, "Slider").locator(".bg-kumo-recessed").first();
    await expect(track).toHaveCSS("outline-style", "solid");
    await expect(track.locator(".bg-kumo-overlay")).toHaveCSS("forced-color-adjust", "none");
    const chosen = sample(page, "Radio").locator('label:has(.sr-only[aria-checked="true"])');
    await expect(chosen).toHaveCSS("outline-width", "2px");
  });
  await test.step("Canvas and legend in forced colors", async () => {
    await group(page, "charts");
    const chart = sample(page, "TimeseriesChart");
    const canvas = chart.locator("canvas").first();
    await expect(canvas).toHaveCSS("background-color", "rgb(20, 61, 205)");
    await expect(canvas).toHaveCSS("forced-color-adjust", "none");
    const swatches = chart.getByRole("button", { name: /CH [123]/ }).locator(".size-2");
    await expect(swatches).toHaveCount(3);
    const colors = await swatches.evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).backgroundColor),
    );
    expect(new Set(colors).size).toBe(3);
    await expect(chart.getByRole("button").first()).toHaveCSS("forced-color-adjust", "auto");
  });
});

test("enlarged navigation and device code fit the narrowest example", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await visit(page, "navigation");
  await page.addStyleTag({ content: "html { font-size: 150% }" });
  const labels = page.locator(
    '.sheet :is([aria-current="page"], [data-sidebar="menu-button"]) .truncate:visible',
  );
  await expect(labels.first()).toBeVisible();
  expect(
    await labels.evaluateAll((els) =>
      els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
    ),
  ).toEqual([]);
  await group(page, "inputs");
  const secret = sample(page, "SensitiveInput");
  await secret.getByRole("button", { name: /masked/ }).press("Enter");
  const input = secret.getByRole("textbox");
  await expect(input).toBeVisible();
  expect(await input.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test("unrelated utility classes and listboxes keep their own styles", async ({ page }) => {
  await visit(page, "inputs");
  const styles = await page.evaluate(() => {
    const sibling = document.createElement("div");
    sibling.innerHTML = `
      <span class="rounded-full">Status</span>
      <label class="font-medium">Reading</label>
      <div role="listbox"><div role="option" aria-selected="true">Range</div></div>`;
    document.body.append(sibling);
    const read = () => [
      getComputedStyle(sibling.querySelector("span")!).borderRadius,
      getComputedStyle(sibling.querySelector("label")!).textTransform,
      getComputedStyle(sibling.querySelector('[role="option"]')!).backgroundColor,
    ];
    const themed = read();
    document.documentElement.removeAttribute("data-theme");
    return { themed, original: read() };
  });
  expect(styles.themed).toEqual(styles.original);
});
