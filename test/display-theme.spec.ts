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

test("table row headers and footers match density, alignment and typography", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 812 });
  await visit(page, "data");
  const table = sample(page, "Table").locator("table");
  await table.evaluate((el) => {
    const firstRow = el.querySelector("tbody tr");
    if (firstRow) {
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = "Row header";
      th.dataset.test = "body-th";
      firstRow.replaceChild(th, firstRow.children[2]!);
      const sticky = document.createElement("th");
      sticky.scope = "row";
      sticky.className = "sticky left-0";
      sticky.textContent = "Pinned";
      sticky.dataset.test = "sticky-th";
      firstRow.replaceChild(sticky, firstRow.children[1]!);
    }
    const tfoot = document.createElement("tfoot");
    tfoot.innerHTML = `
      <tr class="even:bg-kumo-elevated">
        <th scope="row" data-test="foot-th">Total</th>
        <td data-test="foot-td" colspan="5">4 traces</td>
      </tr>
      <tr class="even:bg-kumo-elevated">
        <th scope="row" data-test="foot-th-2">Mean</th>
        <td colspan="5">2.263 V</td>
      </tr>`;
    el.append(tfoot);
  });

  const bodyTh = table.locator('[data-test="body-th"]');
  const stickyTh = table.locator('[data-test="sticky-th"]');
  const footTh = table.locator('[data-test="foot-th"]');
  const footTd = table.locator('[data-test="foot-td"]');
  const footTh2 = table.locator('[data-test="foot-th-2"]');

  await expect(bodyTh).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(bodyTh).toHaveCSS("border-bottom-width", "0px");
  await expect(bodyTh).toHaveCSS("font-size", "12px");
  await expect(bodyTh).toHaveCSS("font-weight", "400");
  await expect(bodyTh).toHaveCSS("text-align", "start");
  await expect(stickyTh).toHaveCSS("background-color", "rgb(215, 224, 255)");

  await expect(table.locator("tfoot tr").first()).toHaveCSS("background-color", "rgb(221, 221, 211)");
  await expect(footTh).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(footTh).toHaveCSS("border-top-color", "rgb(57, 59, 53)");
  await expect(footTh).toHaveCSS("border-top-width", "1px");
  await expect(footTh).toHaveCSS("border-bottom-width", "0px");
  await expect(footTh).toHaveCSS("font-size", "12px");
  await expect(footTh).toHaveCSS("font-weight", "400");
  await expect(footTh).toHaveCSS("text-align", "start");
  await expect(footTh).toHaveCSS("padding-top", "5px");
  await expect(footTd).toHaveCSS("padding-bottom", "5px");
  await expect(footTh2).toHaveCSS("border-top-color", "rgb(171, 173, 162)");

  await table.evaluate((t) => t.style.setProperty("--osc-compact-padding", "0px"));
  await expect(footTh).toHaveCSS("padding-top", "0px");
  await table.locator("thead").evaluate((el) => el.removeAttribute("data-compact"));
  await expect(footTh).toHaveCSS("padding-top", "8px");

  await page.setViewportSize({ width: 480, height: 812 });
  for (const cell of [
    table.locator("thead th").nth(1),
    bodyTh,
    footTh,
    table.locator("tbody td").last(),
  ]) {
    await expect(cell).toHaveCSS("padding-left", "6px");
    await expect(cell).toHaveCSS("padding-right", "6px");
    await expect(cell).toHaveCSS("font-size", "11px");
  }
});

test("button sizing specificity, bold weight and dark display shadow", async ({ page }) => {
  await visit(page, "controls");
  const sizes = sample(page, "RefreshButton");
  const baseButton = sizes.getByRole("button", { name: "base", exact: true });
  const smButton = sizes.getByRole("button", { name: "sm", exact: true });
  const lgButton = sizes.getByRole("button", { name: "lg", exact: true });
  await expect(baseButton).toHaveCSS("font-size", "11px");
  await expect(smButton).toHaveCSS("font-size", "11px");
  await expect(lgButton).toHaveCSS("font-size", "12px");

  // Prepend before the theme stylesheet to verify zero-specificity theme rules.
  await page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent =
      ".custom-key { font-size: 14px; block-size: 40px; } .custom-weight { font-weight: 400; }";
    document.head.prepend(style);
  });
  for (const button of [baseButton, lgButton]) {
    await button.evaluate((el) => el.classList.add("custom-key"));
    await expect(button).toHaveCSS("font-size", "14px");
    await expect(button).toHaveCSS("height", "40px");
  }

  const weights = await page.evaluate(() => {
    const box = document.createElement("div");
    box.innerHTML = '<b>Bold</b><strong>Strong</strong><strong class="custom-weight">Normal</strong>';
    document.body.append(box);
    const result = [...box.children].map((el) => getComputedStyle(el).fontWeight);
    box.remove();
    return result;
  });
  expect(weights).toEqual(["500", "500", "400"]);

  await visit(page);
  const display = page.locator(".scope.osc-display");
  await expect(display).toHaveCSS("box-shadow", /rgba\(255, 255, 255, 0\.6\)/);
  await page.getByRole("button", { name: "Dark mode" }).click();
  await expect(display).not.toHaveCSS("box-shadow", /255, 255, 255/);
});
