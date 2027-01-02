import { AxeBuilder } from "@axe-core/playwright";
import { contained, expect, group, sample, test, visit } from "./helpers";

test("keys, checkbox groups, switches, radio cards and sliders reflect changes", async ({ page }) => {
  await visit(page, "controls");
  await test.step("Pressed and mixed controls", async () => {
    const key = sample(page, "Button").getByRole("button", { name: "Hold" });
    await key.click();
    await expect(key).toHaveAttribute("aria-pressed", "true");
    await expect(key).toHaveCSS("background-color", "rgb(32, 35, 31)");
    const checks = sample(page, "Checkbox");
    const all = checks.getByRole("checkbox", { name: "All", exact: true });
    await expect(all).toHaveAttribute("aria-checked", "mixed");
    await all.click();
    await expect(checks.getByRole("checkbox", { name: "CH 2" })).toBeChecked();
  });
  await test.step("Switch and radio selection", async () => {
    const limit = sample(page, "Switch").getByRole("switch", { name: "Limit bandwidth" });
    await limit.click();
    await expect(limit).toBeChecked();
    await expect(limit).toHaveCSS("background-color", "rgb(22, 63, 198)");
    const slow = sample(page, "Radio").getByRole("radio", { name: /Slow/ });
    await slow.click();
    await expect(slow).toBeChecked();
  });
  await test.step("Keyboard limits and toolbar reset", async () => {
    const gain = sample(page, "Slider").getByRole("slider").first();
    for (const [key, value] of [
      ["End", "12"],
      ["Home", "-12"],
    ] as const) {
      await gain.press(key);
      await expect(gain).toHaveValue(value);
    }
    const toolbar = sample(page, "Toolbar");
    await toolbar.getByRole("button", { name: "Later" }).click();
    await expect(toolbar.getByRole("spinbutton")).toHaveValue("1");
    await toolbar.getByRole("button", { name: "Center" }).click();
    await expect(toolbar.getByRole("spinbutton")).toHaveValue("0");
  });
});

test.describe("button labels", () => {
  test.use({ hasTouch: true });

  test("tapping the text activates ordinary and primary keys", async ({ page }) => {
    await visit(page, "controls");
    const keys = sample(page, "Button");
    const hold = keys.getByRole("button", { name: "Hold" });
    await hold.tap();
    await expect(hold).toHaveAttribute("aria-pressed", "true");
    await keys.getByRole("button", { name: "Run", exact: true }).tap();
    await expect(keys.getByRole("button", { name: "Stop", exact: true })).toBeVisible();
  });
});

test("input validation, tag editing and chip removal", async ({ page }) => {
  await visit(page, "inputs");
  await test.step("Error state, grouped borders and tags", async () => {
    const invalid = sample(page, "Input").getByRole("spinbutton");
    await expect(invalid).toHaveCSS("border-color", "rgb(153, 40, 8)");
    await invalid.fill("10");
    await expect(invalid).toHaveCSS("border-color", "rgb(57, 59, 53)");
    const carrier = sample(page, "InputGroup").getByRole("spinbutton");
    await expect(carrier).toHaveCSS("border-width", "0px");
    await expect(carrier).not.toHaveCSS("box-shadow", /inset/);
    const tags = sample(page, "TagInput");
    await tags.locator("input").first().fill("PWM");
    await tags.locator("input").first().press("Enter");
    await expect(tags).toContainText("PWM");
  });
  await test.step("Remove a combobox chip", async () => {
    await group(page, "pickers");
    const chips = sample(page, "Combobox");
    await chips.getByRole("button", { name: "Remove Phase" }).click();
    await expect(chips.getByRole("button", { name: "Remove Phase" })).toHaveCount(0);
    await expect(chips.getByRole("button", { name: "Remove Period" })).toBeVisible();
    await page.keyboard.press("Escape");
  });
});

test("touch inputs avoid iOS focus zoom across Kumo and native form controls", async ({
  page,
  hasTouch,
}) => {
  const kumoExpected = hasTouch ? "16px" : "12px";
  const bodyExpected = hasTouch ? "16px" : "13px";

  await visit(page, "controls");
  const toolbar = sample(page, "Toolbar");
  await expect(toolbar.getByRole("spinbutton", { name: "Offset" })).toHaveCSS("font-size", kumoExpected);
  await expect(toolbar.getByRole("link", { name: "Plot" })).toHaveCSS("font-size", "12px");
  await contained(page);

  await group(page, "inputs");
  await expect(sample(page, "Input").getByRole("textbox")).toHaveCSS("font-size", kumoExpected);
  await expect(sample(page, "InputGroup").getByRole("spinbutton")).toHaveCSS("font-size", kumoExpected);
  await expect(sample(page, "Textarea").locator("textarea").first()).toHaveCSS(
    "font-size",
    kumoExpected,
  );
  await expect(sample(page, "TagInput").locator("input").first()).toHaveCSS("font-size", kumoExpected);
  await expect(
    sample(page, "OscilloscopeWaveform").getByRole("textbox", { name: "Dictated prompt" }),
  ).toHaveCSS("font-size", bodyExpected);
  await contained(page);

  await group(page, "pickers");
  await expect(sample(page, "Combobox").getByPlaceholder("Select a probe")).toHaveCSS(
    "font-size",
    kumoExpected,
  );
  await expect(sample(page, "Autocomplete").getByPlaceholder("Find a measurement")).toHaveCSS(
    "font-size",
    kumoExpected,
  );

  // Native form controls and custom fields using --osc-field-font inside osc-dialog.
  await page.evaluate(() => {
    const style = document.createElement("style");
    style.id = "test-native-dialog-style";
    style.textContent = `
      #test-native-dialog .test-fields { display: grid; gap: 8px; padding: 12px; }
      #test-native-dialog .test-fields :is(input, textarea, select) { min-height: 28px; }
      .test-palette-input { font-size: var(--osc-field-font, var(--osc-body)); }
    `;
    document.head.append(style);
    const dialog = document.createElement("dialog");
    dialog.id = "test-native-dialog";
    dialog.className = "osc-dialog";
    dialog.setAttribute("aria-label", "Native search dialog");
    dialog.innerHTML = `<div class="test-fields">
      <input id="native-text" type="text" aria-label="Native text">
      <input id="native-search" type="search" aria-label="Native search">
      <input id="custom-palette" type="text" class="test-palette-input" aria-label="Palette search">
      <textarea id="native-textarea" aria-label="Native notes"></textarea>
      <select id="native-select" aria-label="Native select"><option>Option A</option></select>
      <input id="native-button" type="button" value="Apply">
    </div>`;
    document.body.append(dialog);
    dialog.showModal();
  });

  for (const id of ["native-text", "native-search", "native-textarea", "native-select"]) {
    const size = await page
      .locator("#" + id)
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    if (hasTouch) expect(size, id).toBeGreaterThanOrEqual(16);
    else expect(size, id).toBeLessThan(16);
  }
  await expect(page.locator("#custom-palette")).toHaveCSS("font-size", bodyExpected);
  const buttonSize = await page
    .locator("#native-button")
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(buttonSize).toBeLessThan(16);
  const dialogBounds = await page.locator("#test-native-dialog").evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { left: rect.left, right: window.innerWidth - rect.right };
  });
  expect(dialogBounds.left).toBeGreaterThanOrEqual(0);
  expect(dialogBounds.right).toBeGreaterThanOrEqual(0);

  if (hasTouch) {
    // Keep at least 16px when root text shrinks and scale up when enlarged.
    await page.addStyleTag({ content: "html { font-size: 90% }" });
    await expect(page.locator("#custom-palette")).toHaveCSS("font-size", "16px");
    await page.addStyleTag({ content: "html { font-size: 150% }" });
    await expect(page.locator("#custom-palette")).toHaveCSS("font-size", "24px");
    await page.addStyleTag({ content: "html { font-size: 100% }" });
  }

  const audit = await new AxeBuilder({ page })
    .include("#test-native-dialog")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(audit.violations.map((v) => v.id)).toEqual([]);
  await page.evaluate(() => {
    document.getElementById("test-native-dialog")?.remove();
    document.getElementById("test-native-dialog-style")?.remove();
  });
});

test("a range crosses January into February at month end and resets", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 31, 12));
  await visit(page, "pickers/DateRangePicker");
  const range = sample(page, "DateRangePicker");
  const day = (date: string) => range.locator(`[data-day="${date}"] button`);
  await day("2027-01-31").click();
  await day("2027-02-14").click();
  const expected = await page.evaluate(() =>
    [new Date(2027, 0, 31), new Date(2027, 1, 14)].map((d) => d.toLocaleDateString()).join(" – "),
  );
  await expect(range.locator("output")).toHaveText(expected);
  await range.getByRole("button", { name: "Reset dates" }).click();
  await expect(range.locator("output")).toHaveCount(0);
  await expect(range.locator("[data-selected]")).toHaveCount(0);
  await range.getByRole("button", { name: /next month/i }).click();
  await expect(range.getByRole("grid").first()).toHaveAccessibleName("February 2027");
});

test("navigation, tabs, table selection and disclosure", async ({ page }) => {
  await visit(page, "navigation");
  await test.step("Linked tabs and navigation", async () => {
    await sample(page, "MenuBar").getByRole("button", { name: "Bars" }).click();
    await expect(sample(page, "MenuBar").locator("output")).toHaveText("Bars");
    const timing = page.getByRole("tab", { name: "Timing" });
    await timing.first().click();
    await expect(timing.last()).toHaveAttribute("aria-selected", "true");
    await sample(page, "TableOfContents").getByRole("link", { name: "Trigger" }).press("Enter");
    await expect(sample(page, "TableOfContents").locator("output")).toHaveText("Rising edge");
    const pager = sample(page, "Pagination");
    await pager.getByRole("button", { name: "Next page" }).click();
    await expect(pager.getByLabel("Page number")).toHaveValue("3");
    const sidebar = sample(page, "Sidebar");
    await sidebar.getByRole("button", { name: "Limit" }).click();
    await expect(sidebar.locator("output")).toHaveText("20 MHz");
    await sidebar.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(sidebar.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  });
  await test.step("Select every table row", async () => {
    await group(page, "data");
    const results = sample(page, "Table");
    const select = results.getByRole("checkbox").first();
    await expect(select).toHaveAttribute("aria-checked", "mixed");
    await select.click();
    await expect(results.getByRole("cell").getByRole("checkbox", { checked: true })).toHaveCount(4);
    await expect(select).toBeChecked();
  });
  await test.step("Disclose the sample count", async () => {
    const panel = sample(page, "Collapsible");
    await panel.getByRole("button").click();
    await expect(panel.getByText(/3000 samples/)).toBeVisible();
  });
});
