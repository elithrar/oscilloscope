import { contained, expect, sample, test, visit } from "./helpers";

test("nested menus honor keyboard selection in light and dark modes", async ({ page }) => {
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

test("popover, dialog and drawer keep their dimensions and focus behavior", async ({ page }) => {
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

test("deletion confirmation, restore and toast use working buttons", async ({ page }) => {
  await visit(page, "overlays");
  const remove = sample(page, "DeleteResource");
  await remove.getByRole("button").click();
  const dialog = page.getByRole("dialog");
  const confirm = dialog.getByRole("button", { name: "Delete preset" });
  await expect(confirm).toBeDisabled();
  await dialog.getByRole("textbox").fill("demo");
  await confirm.click();
  await remove.getByRole("button", { name: "Restore example" }).click();
  await expect(remove.getByRole("button")).toHaveText("Delete preset");
  await sample(page, "Toasty").getByRole("button", { name: "Success" }).click();
  const toast = page.locator('[data-kumo-part="surface"]');
  await expect(toast).toContainText("Trace saved");
  await expect(toast).toHaveCSS("border-radius", "0px");
  await toast.locator('[data-kumo-part="close"]').click();
  await expect(toast).toBeHidden();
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
    expect(bounds.delta).toBeLessThanOrEqual(1);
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
  // Exercise Kumo's real copy action without modifying the OS clipboard.
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value: string) => {
          document.body.dataset.copied = value;
        },
      },
    }),
  );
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
