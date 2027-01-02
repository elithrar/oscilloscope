import { contained, expect, sample, stubClipboard, test, visit } from "./helpers";
import { AxeBuilder } from "@axe-core/playwright";

test("nested menus support keyboard navigation and pointer selection in both modes", async ({
  page,
}) => {
  await visit(page, "overlays");
  const trigger = sample(page, "DropdownMenu").getByRole("button");
  for (const mode of ["Dark mode", "Light mode"]) {
    await trigger.focus();
    await trigger.press("ArrowDown");
    const menu = page.getByRole("menu").first();
    await expect(menu).toBeVisible();
    await expect(menu).toHaveCSS("font-family", /Fira Mono/);
    const focused = menu.locator("[data-highlighted]").first();
    await expect(focused).toHaveCSS("background-color", "rgb(22, 63, 198)");
    await expect(focused).toHaveCSS("color", "rgb(255, 255, 255)");
    await expect(focused).toBeFocused();
    await page.keyboard.press("End");
    const precision = menu.getByRole("menuitem", { name: "Precision" });
    await expect(precision).toHaveAttribute("data-highlighted", "");
    await precision.press("ArrowRight");
    const radio = page.getByRole("menuitemradio", { name: /3 digits/ });
    await expect(radio).toBeVisible();
    await contained(page);
    await radio.click();
    await expect(radio).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await page.getByRole("button", { name: mode }).click();
  }
  await trigger.click();
  await page.getByRole("menuitem", { name: "Peak voltage", exact: true }).click();
  await expect(trigger).toHaveText("Peak voltage");
});

test("overlays fit the viewport and closing the dialog restores focus", async ({ page }) => {
  await visit(page, "overlays");
  for (const name of ["Popover", "Dialog", "LayerDialog"]) {
    const trigger = sample(page, name).getByRole("button").first();
    await trigger.click();
    const popup = page.getByRole("dialog");
    await expect(popup).toBeVisible();
    await expect(popup).toHaveCSS("border-radius", "0px");
    await contained(page);
    const width = await popup.evaluate((e) => e.getBoundingClientRect().width);
    expect(width).toBeLessThanOrEqual(Math.min(576, page.viewportSize()?.width ?? 0));
    if (name === "LayerDialog") {
      const innerCard = popup
        .locator(":scope > div")
        .filter({ has: page.locator("[data-drawer-content]") });
      await expect(innerCard).toHaveCSS("box-shadow", "none");
      await expect(innerCard).toHaveCSS("border-top-width", "0px");
      await expect(innerCard).toHaveCSS("outline-style", "none");
      await expect(innerCard).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await popup.getByRole("switch", { name: "Minor grid" }).click();
      await expect(popup.locator(".graticule")).toHaveCount(0);
    }
    await page.keyboard.press("Escape");
    await expect(popup).toBeHidden();
    if (name === "Dialog") await expect(trigger).toBeFocused();
  }
  const save = sample(page, "Dialog").getByRole("button");
  await save.click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(save).toHaveText("Saved trace");
});

test("the inspection dialog focuses its title, keeps menus inside and restores the opener", async ({
  page,
  isMobile,
}) => {
  await visit(page, "overlays/OscilloscopeDialog");
  const opener = sample(page, "OscilloscopeDialog").getByRole("button", { name: "Inspect capture" });
  if (isMobile) await opener.tap();
  else await opener.press("Enter");
  const dialog = page.getByRole("dialog");
  const title = dialog.getByRole("heading");
  const close = dialog.getByRole("button", { name: "Close", exact: true });
  await expect(dialog).toHaveAccessibleName("Capture results");
  await expect(title).toBeFocused();
  await expect(title).toHaveCSS("outline-style", "none");
  const width = await dialog.evaluate((el) => el.getBoundingClientRect().width);
  if (isMobile) expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
  else expect(width).toBe(960);
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(audit.violations.map((v) => v.id)).toEqual([]);
  await expect(page.getByText("Close (Esc)", { exact: true })).toHaveCount(0);

  // The focused action disappears when changing views.
  const units = dialog.getByRole("button", { name: "Units…" });
  if (isMobile) await units.tap();
  else await units.press("Enter");
  await expect(dialog).toHaveAccessibleName("Display units");
  await expect(title).toBeFocused();
  const picker = dialog.getByRole("combobox");
  await picker.press("Enter");
  await expect(dialog.getByRole("option", { selected: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(picker).toBeFocused();
  await picker.press("Enter");
  await dialog.getByRole("option", { name: "Millivolts" }).click();
  await dialog.getByRole("button", { name: "Back to results" }).press("Enter");
  await expect(dialog.getByRole("cell", { name: "3200" })).toBeVisible();
  await expect(title).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  if (!isMobile) await expect(opener).toBeFocused();

  await opener.press("Enter");
  await close.focus();
  await expect(close).toHaveCSS("outline-style", "solid");
  await expect(dialog.getByText("Close (Esc)", { exact: true })).toBeVisible();
  await close.press("Enter");
  await expect(opener).toBeFocused();
  await opener.click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(2, 2);
  await expect(dialog).toBeHidden();
});

test("the about dialog renders a centered logo plate, fits both modes, and restores focus", async ({
  page,
  isMobile,
}) => {
  await visit(page, "overlays/OscilloscopeAboutDialog");
  const opener = sample(page, "OscilloscopeAboutDialog").getByRole("button", {
    name: "About Oscilloscope",
    exact: true,
  });
  if (isMobile) await opener.tap();
  else await opener.press("Enter");
  const dialog = page.getByRole("dialog");
  const title = dialog.getByRole("heading", { name: "About Oscilloscope" });
  const plate = dialog.locator(".osc-about-logo-plate");
  const lines = dialog.locator(".osc-about-lines");

  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveClass(/osc-about-dialog/);
  await expect(dialog).toHaveAccessibleName("About Oscilloscope");
  await expect(title).toBeFocused();
  await expect(plate).toBeVisible();
  await expect(plate).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(lines).toContainText("BSD-3-Clause license");
  await expect(lines).toContainText("Oscilloscope is a Kumo theme");
  await expect(lines).toContainText("Matt Silverlock");
  await expect(dialog.locator(".osc-dialog-body")).toHaveCSS("text-align", "center");

  const width = await dialog.evaluate((el) => el.getBoundingClientRect().width);
  const viewportWidth = page.viewportSize()?.width ?? 0;
  expect(width).toBeLessThanOrEqual(Math.min(496, viewportWidth));
  await contained(page);

  for (const dark of [false, true]) {
    if (dark) await page.evaluate(() => document.documentElement.setAttribute("data-mode", "dark"));
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(audit.violations.map((v) => v.id)).toEqual([]);
  }
  await page.evaluate(() => document.documentElement.removeAttribute("data-mode"));

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  if (!isMobile) await expect(opener).toBeFocused();

  const iconOpener = sample(page, "OscilloscopeAboutDialog").getByRole("button", {
    name: "Open About Oscilloscope",
  });
  await iconOpener.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(dialog).toBeHidden();
});

test("non-closedBy backdrop fallback ignores pointer drags across the dialog edge", async ({ page }) => {
  await page.addInitScript(() => {
    delete (HTMLDialogElement.prototype as { closedBy?: unknown }).closedBy;
  });
  await visit(page, "overlays/OscilloscopeDialog");
  await sample(page, "OscilloscopeDialog").getByRole("button", { name: "Inspect capture" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.evaluate((el) => el.removeAttribute("closedby"));

  const rect = await dialog.boundingBox();
  if (!rect) throw new Error("Missing dialog bounds");

  // Drag starting inside the body and releasing on the backdrop must not close.
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(2, 2);
  await page.mouse.up();
  await expect(dialog).toBeVisible();
  await page.evaluate(() => window.getSelection()?.removeAllRanges());

  // Drag starting on the 5px dialog frame and releasing on the backdrop must not close.
  await page.mouse.move(rect.x + 2, rect.y + 2);
  await page.mouse.down();
  await page.mouse.move(2, 2);
  await page.mouse.up();
  await expect(dialog).toBeVisible();

  // Drag starting on the backdrop and releasing inside the dialog must not close.
  await page.mouse.move(2, 2);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.up();
  await expect(dialog).toBeVisible();

  // A true backdrop click closes the dialog via the JS fallback.
  await page.mouse.click(2, 2);
  await expect(dialog).toBeHidden();
});

test("deletion confirmation, restore and toast use working buttons", async ({ page }) => {
  await visit(page, "overlays");
  await test.step("Confirm deletion and restore the example", async () => {
    const remove = sample(page, "DeleteResource");
    await remove.getByRole("button").click();
    const dialog = page.getByRole("dialog");
    const confirm = dialog.getByRole("button", { name: "Delete preset" });
    await expect(confirm).toBeDisabled();
    await dialog.getByRole("textbox").fill("demo");
    await confirm.click();
    await remove.getByRole("button", { name: "Restore example" }).click();
    await expect(remove.getByRole("button")).toHaveText("Delete preset");
  });
  await test.step("Show and dismiss a toast", async () => {
    await sample(page, "Toasty").getByRole("button", { name: "Success" }).click();
    const toast = page.locator('[data-kumo-part="surface"]');
    await expect(toast).toContainText("Trace saved");
    await expect(toast).toHaveCSS("border-radius", "0px");
    await toast.locator('[data-kumo-part="close"]').click();
    await expect(toast).toBeHidden();
  });
});

test("picker lists fill the menu and stay inside the viewport", async ({ page }) => {
  await visit(page, "pickers");
  for (const name of ["Select", "Combobox", "Autocomplete"]) {
    const entry = sample(page, name).locator("button,input").first();
    await entry.click();
    if (name === "Autocomplete") await page.keyboard.type("ampl");
    await page.keyboard.press("ArrowDown");
    const list = page.getByRole("listbox");
    await expect(list).toBeVisible();
    const highlighted = list.locator("[data-highlighted]");
    await expect(highlighted).toHaveCSS("background-color", "rgb(22, 63, 198)");
    const bounds = await highlighted.evaluate((e) => {
      const row = e.getBoundingClientRect();
      const list = e.closest("[role=listbox]");
      return {
        left: row.left,
        right: innerWidth - row.right,
        delta: (list?.clientWidth ?? 0) - e.clientWidth,
      };
    });
    expect(Math.abs(bounds.delta), name).toBeLessThanOrEqual(1);
    expect(Math.min(bounds.left, bounds.right)).toBeGreaterThanOrEqual(0);
    const label = await highlighted.textContent();
    await page.keyboard.press("Enter");
    await expect(list).toBeHidden();
    if (await entry.evaluate((e) => e instanceof HTMLInputElement))
      await expect(entry).toHaveValue(label ?? "");
    else await expect(entry).toContainText(label ?? "");
  }
});

test("keyboard users can reveal and mask the example value", async ({ page, browserName }) => {
  // WebKit on macOS uses Option-Tab to include native buttons.
  const nextControl = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await visit(page, "inputs");
  const secret = sample(page, "SensitiveInput");
  const masked = secret.locator('[data-kumo-part="masked-container"]');
  await masked.focus();
  const copy = secret.getByRole("button", { name: "Copy to clipboard" });
  await expect(masked.getByRole("button")).toHaveCount(0);
  await masked.press(nextControl);
  await expect(copy).toBeFocused();
  await masked.press("Enter");
  const value = secret.getByRole("textbox");
  await expect(value).toHaveValue("SAMPLE-042");
  await expect(value).toHaveCSS("box-shadow", "none");
  await secret.getByRole("button", { name: "Hide value" }).click();
  await expect(masked).toBeVisible();
  await stubClipboard(page);
  await copy.focus();
  await copy.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-copied", "SAMPLE-042");
  await masked.press("Enter");
  await value.fill("SAMPLE-043");
  await value.press("Escape");
  await expect(masked).toBeFocused();
  await masked.press(nextControl);
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-copied", "SAMPLE-043");
});
