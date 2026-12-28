import { contained, expect, test, visit } from "./helpers";

test("changing channels updates the trace, the readings and the spectrum", async ({
  page,
  isMobile,
}) => {
  await visit(page);
  const table = page.getByRole("table", { name: "Signal channels" });
  const channel = table.locator("tbody tr").first();
  const traces = page.locator("path.trace");
  await expect(traces).toHaveCount(3);
  await expect(channel.locator("td").last()).toHaveText("2.263");
  await test.step("Preview, cancel and reject invalid amplitudes", async () => {
    const amplitude = page.getByRole("spinbutton", { name: "CH 1 amplitude (V)" });
    await amplitude.fill("4");
    await expect(channel.locator("td").last()).toHaveText("2.828");
    await amplitude.press("Escape");
    await expect(amplitude).toHaveValue("3.2");
    await amplitude.fill("4.1");
    await expect(amplitude).toHaveAttribute("aria-invalid", "true");
    await expect(channel.locator("td").last()).toHaveText("2.263");
    await amplitude.press("Enter");
    await expect(amplitude).toHaveValue("3.2");
  });

  const waveform = page.getByRole("combobox", { name: "CH 1 waveform" });
  await test.step("Switch waveform and hide its channel", async () => {
    await waveform.click();
    const option = page.getByRole("option", { name: "Square" });
    await expect(option).toBeVisible();
    const widths = await option.evaluate((e) => [e.clientWidth, e.parentElement?.clientWidth]);
    expect(widths[0]).toEqual(widths[1]);
    await option.click();
    await expect(channel.locator("td").last()).toHaveText("3.200");
    await page.getByRole("checkbox", { name: "Show CH 1", exact: true }).click();
    await expect(traces).toHaveCount(2);
  });
  await test.step("Spectrum peaks and scale", async () => {
    await page.getByRole("tab", { name: "Spectrum" }).click();
    // A vertical SVG line has a zero-width bounding box in Blink and WebKit.
    const firstPeak = page.locator(".spikes").first();
    await expect(firstPeak).toHaveCSS("stroke-width", "2px");
    await expect(firstPeak).toHaveAttribute("d", /^M50 800v-/);
    expect(
      await firstPeak.evaluate((path) => path instanceof SVGPathElement && path.getTotalLength()),
    ).toBeCloseTo(389.07, 1);
    await expect(page.locator(".x-axis span").last()).toHaveText("2000");
    if (isMobile) {
      await page.getByRole("combobox", { name: "Frequency scale" }).click();
      await page.getByRole("option", { name: "50 Hz/div", exact: true }).click();
    } else {
      await page.getByRole("button", { name: "50 Hz", exact: true }).click();
      await page.getByRole("button", { name: "None", exact: true }).click();
      await expect(page.getByText("All channels off")).toBeVisible();
      await page.getByRole("button", { name: "All", exact: true }).click();
      await expect(firstPeak).toHaveAttribute("d", /^M400 800v-/);
    }
    await expect(page.locator(".x-axis span").last()).toHaveText("500");
  });
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(traces).toHaveCount(3);
  await expect(waveform).toHaveText("Sine");
  await expect(page.locator(".x-axis span").last()).toHaveText("10");
  await contained(page);
});

test("display colors preserve readings and distinguish monochrome channels", async ({ page }) => {
  await visit(page);
  const scope = page.locator(".scope");
  const first = scope.locator(".trace").first();
  const freq = page.getByLabel("CH 1 frequency (Hz)", { exact: true });
  await freq.fill("250");
  await freq.blur();
  const path = await first.getAttribute("d");
  for (const [name, background, ink] of [
    ["Green on black", "rgb(0, 0, 0)", "rgb(100, 255, 145)"],
    ["White on red", "rgb(196, 24, 33)", "rgb(255, 255, 255)"],
  ] as const) {
    const key = page.getByRole("button", { name });
    await key.click();
    await expect(key).toHaveAttribute("aria-pressed", "true");
    await expect(scope).toHaveCSS("background-color", background);
    await expect(first).toHaveCSS("stroke", ink);
    expect(await first.getAttribute("d")).toBe(path);
    const patterns = await scope
      .locator(".trace")
      .evaluateAll((lines) => lines.map((line) => getComputedStyle(line).strokeDasharray));
    expect(new Set(patterns).size).toBe(3);
    await expect(page.locator(".swatch path").nth(1)).toHaveCSS("stroke-dasharray", patterns[1]!);
    await scope.getByRole("slider").focus();
    await expect(scope.locator(".point")).toHaveCSS("background-color", background);
    await expect(freq).toHaveValue("250");
  }
  await page.getByRole("tab", { name: "Spectrum" }).click();
  await expect(scope.locator(".spikes").first()).toHaveCSS("stroke", "rgb(255, 255, 255)");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByRole("button", { name: "Blue" })).toHaveAttribute("aria-pressed", "true");
  await expect(scope).toHaveCSS("background-color", "rgb(20, 61, 205)");
  await expect(first).toHaveCSS("stroke", "rgb(255, 253, 240)");
});

test("showing more traces keeps the channel controls in place on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await visit(page);
  const table = page.getByRole("table", { name: "Signal channels" });
  const top = () => table.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  const start = await top();
  for (const channel of [4, 5, 6]) {
    await table.getByRole("checkbox", { name: "Show CH " + channel, exact: true }).click();
    await expect(page.locator(".legend > span")).toHaveCount(channel);
    expect(await top()).toBeCloseTo(start);
  }
  await page.getByRole("tab", { name: "Spectrum" }).click();
  expect(await top()).toBeCloseTo(start);
  await contained(page);
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.addStyleTag({ content: "html { font-size: 150% }" });
  await expect(page.getByRole("combobox", { name: "Frequency scale" })).toBeVisible();
  await contained(page);
  await page.setViewportSize({ width: 320, height: 812 });
  await page.addStyleTag({ content: "html { font-size: 100% }" });
  const plot = page.getByRole("tablist", { name: "Plot" });
  await expect(plot.getByRole("tab", { selected: true })).toHaveCSS(
    "background-color",
    "rgb(245, 247, 255)",
  );
  await expect(plot).not.toHaveAttribute("data-overflowing");
  await page.addStyleTag({ content: "html { font-size: 175% }" });
  await expect(page.locator(".x-axis")).toHaveText(/^0\s*1000\s*2000$/, { useInnerText: true });
  await contained(page);

  // The fixed-size trace keys can be taller than the text at smaller font sizes.
  await page.addStyleTag({ content: "html { font-size: 90% }" });
  const sixChannels = await top();
  await page.getByRole("button", { name: "Reset" }).click();
  expect(await top()).toBeCloseTo(sixChannels);
});

test("navigation and channel readings fit enlarged text and page zoom", async ({ page }) => {
  await visit(page);
  await page.getByLabel("CH 1 frequency (Hz)", { exact: true }).fill("2000");
  await page.getByLabel("CH 1 phase (degrees)", { exact: true }).fill("-360");
  // Safari page zoom reduces the layout viewport. Text-only zoom leaves it intact.
  for (const [width, scale] of [
    [320, 200],
    [390, 200],
    [195, 100],
    [156, 100],
    [130, 100],
  ] as const) {
    await test.step(`${width}px at ${scale}% text`, async () => {
      await page.setViewportSize({ width, height: 812 });
      await page.evaluate((size) => (document.documentElement.style.fontSize = size + "%"), scale);
      await contained(page);
    });
  }
  await page.locator(".channels label").first().click();
  await expect(page.getByLabel("CH 1 frequency (Hz)", { exact: true })).toBeFocused();
  await page.getByRole("tab", { name: "Components" }).click();
  const picker = page.getByRole("combobox", { name: "Component group" });
  await picker.click();
  await page.getByRole("option", { name: "Layout & data" }).click();
  await expect(picker).toHaveText("Layout & data");
  expect(
    await picker.locator(".truncate").evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
});

test("the plot has a keyboard and pointer readout", async ({ page, hasTouch }) => {
  await visit(page);
  const cursor = page.getByRole("slider", { name: "Plot cursor" });
  await cursor.focus();
  await cursor.press("Home");
  await expect(cursor).toHaveAttribute("aria-valuetext", /^0\.00 ms CH 1 0\.00 V/);
  await cursor.press("ArrowRight");
  await expect(page.locator(".point")).toContainText("0.01 ms");
  await cursor.blur();
  await expect(page.locator(".point")).toHaveCount(0);
  const plot = page.locator(".plot");
  if (hasTouch) await plot.tap({ position: { x: 40, y: 32 } });
  else await plot.hover({ position: { x: 40, y: 32 } });
  await expect(page.locator(".point")).toBeVisible();
  await expect(page.locator(".cursor i")).toHaveCount(3);
});

test("a touch readout survives Safari's follow-up mouse press until dismissal", async ({ page }) => {
  await visit(page);
  const plot = page.locator(".plot");
  const cursor = page.getByRole("slider", { name: "Plot cursor" });
  // Desktop WebKit omits the compatibility mousedown sent by iOS after touchend.
  const tap = async (offset: number) => {
    const allowed = await plot.evaluate((el, x) => {
      const clientX = el.getBoundingClientRect().left + x;
      const init = { bubbles: true, cancelable: true, clientX, pointerType: "touch", isPrimary: true };
      el.dispatchEvent(new PointerEvent("pointerdown", init));
      el.dispatchEvent(new PointerEvent("pointerup", init));
      return el.dispatchEvent(new MouseEvent("mousedown", init));
    }, offset);
    expect(allowed).toBe(false);
    await expect(cursor).toBeFocused();
    await expect(page.locator(".point")).toBeVisible();
  };
  await tap(40);
  const first = await cursor.inputValue();
  await tap(160);
  expect(await cursor.inputValue()).not.toBe(first);
  await plot.dispatchEvent("pointercancel", { pointerType: "touch" });
  await expect(page.locator(".point")).toHaveCount(0);
  await tap(100);
  await page.locator(".plot-footer").click();
  await expect(page.locator(".point")).toHaveCount(0);
});

test("display mode persists, narrow layouts fit, and touch inputs stay legible", async ({
  page,
  hasTouch,
}) => {
  await visit(page);
  const input = page.getByRole("spinbutton", { name: "CH 1 frequency (Hz)" });
  await expect(input).toHaveCSS("font-size", hasTouch ? "16px" : "12px");
  await expect(input).toHaveCSS("font-family", /Fira Mono/);
  await expect(input).toHaveCSS("border-radius", "0px");
  await page.getByRole("button", { name: "Dark mode" }).click();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await page.reload();
  await expect(page.getByRole("button", { name: "Light mode" })).toBeVisible();
  for (const selector of ["html", "body", ".case"])
    await expect(page.locator(selector)).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(page.locator("body")).toHaveCSS("background-image", "none");
  await expect(page.locator(".scope")).toHaveCSS("background-color", "rgb(20, 61, 205)");
  for (const width of [1440, 1024, 851, 768, 731, 530, 390, 320]) {
    await test.step("Fit " + width + " px", async () => {
      await page.setViewportSize({ width, height: 812 });
      await contained(page);
    });
  }
  await page.getByRole("button", { name: "Light mode" }).click();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
});

test("a direct catalogue visit defers the instrument and later preserves channel edits", async ({
  page,
}) => {
  await visit(page, "controls");
  await expect(page.locator(".scope")).toHaveCount(0);
  await page.getByRole("tab", { name: "Instrument" }).click();
  const field = page.getByLabel("CH 1 frequency (Hz)", { exact: true });
  const paths = () => page.locator(".trace").evaluateAll((els) => els.map((el) => el.getAttribute("d")));
  await expect(field).toBeVisible();
  const before = await paths();
  await field.press("ArrowUp");
  const edited = await paths();
  expect(edited[0]).not.toEqual(before[0]);
  expect(edited.slice(1)).toEqual(before.slice(1));
  await page.getByRole("tab", { name: "Components" }).click();
  await expect(page.locator(".sheet")).toBeVisible();
  await page.goBack();
  await expect(field).toHaveValue("201");
  expect(await paths()).toEqual(edited);
});
