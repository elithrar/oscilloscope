import { expect, group, sample, test, visit } from "./helpers";

test("keys, checkbox groups, switches, radio cards and sliders reflect changes", async ({ page }) => {
  await visit(page, "controls");
  const key = sample(page, "Button").getByRole("button", { name: "Hold" });
  await key.click();
  await expect(key).toHaveAttribute("aria-pressed", "true");
  await expect(key).toHaveCSS("background-color", "rgb(32, 35, 31)");
  const checks = sample(page, "Checkbox");
  const all = checks.getByRole("checkbox", { name: "All", exact: true });
  await expect(all).toHaveAttribute("aria-checked", "mixed");
  await all.click();
  await expect(checks.getByRole("checkbox", { name: "CH 2" })).toBeChecked();
  const limit = sample(page, "Switch").getByRole("switch", { name: "Limit bandwidth" });
  await limit.click();
  await expect(limit).toBeChecked();
  await expect(limit).toHaveCSS("background-color", "rgb(22, 63, 198)");
  const slow = sample(page, "Radio").getByRole("radio", { name: /Slow/ });
  await slow.click();
  await expect(slow).toBeChecked();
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

test("input states, chip editing and both calendar pickers", async ({ page }) => {
  await visit(page, "inputs");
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

  await group(page, "pickers");
  const chips = sample(page, "Combobox");
  await chips.getByRole("button", { name: "Remove Phase" }).click();
  await expect(chips.getByRole("button", { name: "Remove Phase" })).toHaveCount(0);
  await expect(chips.getByRole("button", { name: "Remove Period" })).toBeVisible();
  await page.keyboard.press("Escape");
  const single = sample(page, "DatePicker");
  await single.getByText("11", { exact: true }).first().click();
  await expect(single.locator("[data-selected] button")).toHaveText("11");
  const range = sample(page, "DateRangePicker");
  await range.getByText("10", { exact: true }).first().click();
  await range.getByText("14", { exact: true }).first().click();
  await expect(range.locator("output")).not.toContainText("…");
  await range.getByRole("button", { name: "Reset Dates" }).click();
  await expect(range.locator("output")).toHaveCount(0);
});

test("navigation, tabs, table selection and disclosure", async ({ page }) => {
  await visit(page, "navigation");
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
  await group(page, "data");
  const results = sample(page, "Table");
  const select = results.getByRole("checkbox").first();
  await expect(select).toHaveAttribute("aria-checked", "mixed");
  await select.click();
  await expect(results.getByRole("checkbox").last()).toBeChecked();
  const panel = sample(page, "Collapsible");
  await panel.getByRole("button").click();
  await expect(panel.getByText(/3000 samples/)).toBeVisible();
});
