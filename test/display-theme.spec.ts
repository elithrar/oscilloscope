import { expect, sample, test, visit } from "./helpers";

test("compact table density reaches body cells and leaves ordinary tables alone", async ({ page }) => {
  await visit(page, "data");
  const table = sample(page, "Table").locator("table");
  const head = table.locator("thead th").first();
  const cell = table.locator("tbody td").first();
  await expect(head).toHaveCSS("padding-top", "5px");
  await expect(cell).toHaveCSS("padding-bottom", "5px");
  await table.evaluate((t) => t.style.setProperty("--osc-compact-padding", "0px"));
  await expect(cell).toHaveCSS("padding-top", "0px");
  await table.locator("thead").evaluate((el) => el.removeAttribute("data-compact"));
  await expect(cell).toHaveCSS("padding-top", "8px");
});

test("grouped display keys remain legible and compact in either mode", async ({ page, hasTouch }) => {
  await page.setViewportSize({ width: 1140, height: 800 });
  await visit(page);
  const group = page.locator(".timebase-keys");
  const selected = group.locator('[aria-pressed="true"]');
  const other = group.locator('[aria-pressed="false"]').first();
  await expect(other).toHaveCSS("height", hasTouch ? "34px" : "26px");
  await group.evaluate((el) => el.classList.add("osc-display"));
  for (const mode of ["light", "dark"]) {
    await page.evaluate((mode) => {
      document.documentElement.dataset.mode = mode;
    }, mode);
    await expect(other).toHaveCSS("height", hasTouch ? "24px" : "23px");
    await expect(other).toHaveCSS("color", "rgb(255, 255, 255)");
    await expect(other).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(selected).toHaveCSS("color", "rgb(16, 54, 179)");
    await expect(selected).toHaveCSS("background-color", "rgb(246, 248, 255)");
  }
  if (hasTouch) {
    const target = await other.evaluate((el) => {
      const { x, y, width, bottom } = el.getBoundingClientRect();
      const hit = (at: number) => el.contains(document.elementFromPoint(x + width / 2, at));
      return {
        height: getComputedStyle(el, "::after").height,
        top: hit(y - 4),
        bottom: hit(bottom + 4),
      };
    });
    expect(target).toEqual({ height: "34px", top: true, bottom: true });
  }
});

test("a narrow small select fits a short label and constrains a long one", async ({
  page,
  hasTouch,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await visit(page, "type");
  const picker = page.getByRole("combobox", { name: "Component group" });
  await page.addStyleTag({ content: ".rail .mobile-group { flex: 0 0 108px }" });
  await expect(picker).toContainText("Text & code");
  const value = picker.locator(".truncate");
  expect(await value.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await picker.click();
  const option = page.getByRole("option", { name: "Layout & data" });
  await expect(option).toBeVisible();
  if (hasTouch) expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await option.click();
  await expect(picker).toContainText("Layout & data");
  expect(await picker.evaluate((el) => el.parentElement!.scrollWidth)).toBeLessThanOrEqual(108);
  await expect(picker).toHaveCSS("width", "108px");
});

test("instrument glyphs resolve to Fira Mono at both theme weights", async ({ page }) => {
  await visit(page);
  for (const weight of [400, 500]) {
    for (const glyph of ["Δ", "≥"]) {
      const faces = await page.evaluate(
        async ([weight, glyph]) => {
          const fonts = await document.fonts.load(weight + ' 12px "Fira Mono"', glyph);
          return fonts.map((font) => font.weight);
        },
        [String(weight), glyph],
      );
      expect(faces, glyph).toContain(String(weight));
    }
  }
});

test("only opted-in SVG plots retain the display backing in forced colors", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Forced color emulation requires Chromium");
  await visit(page);
  const display = page.locator(".osc-display.scope");
  await display.evaluate((el) =>
    el.insertAdjacentHTML(
      "beforeend",
      '<svg class="osc-plot" width="10" height="10"></svg><svg class="icon" width="10" height="10"></svg>',
    ),
  );
  const icon = display.locator("svg.icon");
  const plot = display.locator("svg.osc-plot");
  await expect(plot).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.emulateMedia({ forcedColors: "active" });
  await expect(plot).toHaveCSS("background-color", "rgb(20, 61, 205)");
  await expect(plot).toHaveCSS("forced-color-adjust", "none");
  const outside = await page.evaluate(() => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    document.body.append(svg);
    const adjustment = getComputedStyle(svg).forcedColorAdjust;
    svg.remove();
    return adjustment;
  });
  await expect(icon).toHaveCSS("forced-color-adjust", outside);
});
