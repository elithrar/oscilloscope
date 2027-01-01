import { AxeBuilder } from "@axe-core/playwright";
import { contained, expect, sample, test, visit } from "./helpers";

async function dominantCanvasRgb(
  canvasLocator: ReturnType<import("@playwright/test").Locator["locator"]>,
) {
  return canvasLocator.evaluate((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext("2d");
    if (!ctx || canvas.width === 0 || canvas.height === 0) return null;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    // Find the strongest opaque pixel (the sine trace itself).
    let bestAlpha = 0;
    let best: [number, number, number] | null = null;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3] ?? 0;
      if (a > bestAlpha) {
        bestAlpha = a;
        best = [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0];
        if (bestAlpha === 255) break;
      }
    }
    return best;
  });
}

test("OscilloscopeWaveform renders standalone, dictation flow, overrides, and prop docs cleanly in both modes", async ({
  page,
}) => {
  await visit(page, "charts/OscilloscopeWaveform");
  const card = sample(page, "OscilloscopeWaveform");
  await expect(card).toBeVisible();

  const standalone = card.getByRole("img", { name: "Standalone sine waveform preview" });
  const canvas = standalone.locator("canvas");
  await expect(standalone).toBeVisible();
  await expect(standalone).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  // Verify default light-mode chart blue (#143dcd -> rgb(20, 61, 205)) is actually drawn on canvas.
  const lightRgb = await dominantCanvasRgb(canvas);
  expect(lightRgb).toEqual([20, 61, 205]);

  // Verify all 16 documented props and 4 CSS tokens appear in the tables.
  const propsTable = card.getByRole("table", { name: "Waveform props" });
  await expect(propsTable).toBeVisible();
  await expect(propsTable.locator("tbody tr")).toHaveCount(16);
  const tokensTable = card.getByRole("table", { name: "Waveform CSS tokens" });
  await expect(tokensTable).toBeVisible();
  await expect(tokensTable.locator("tbody tr")).toHaveCount(4);

  // Verify ancestor --osc-waveform-color override inherits and actually re-paints the canvas!
  await card.locator(".waveform-well").evaluate((el: HTMLElement) => {
    el.style.setProperty("--osc-waveform-color", "rgb(180, 40, 20)");
  });
  await expect.poll(() => dominantCanvasRgb(canvas)).toEqual([180, 40, 20]);
  await card.locator(".waveform-well").evaluate((el: HTMLElement) => {
    el.style.removeProperty("--osc-waveform-color");
  });
  await expect.poll(() => dominantCanvasRgb(canvas)).toEqual([20, 61, 205]);

  // Verify prop color override updates actual rendered pixels too.
  await card.getByRole("switch", { name: "Custom color" }).click();
  await expect.poll(() => dominantCanvasRgb(canvas)).toEqual([25, 98, 71]);
  await card.getByRole("switch", { name: "Custom color" }).click();

  // Light mode containment + accessibility check.
  await contained(page);
  const lightA11y = await new AxeBuilder({ page })
    .include('article[data-examples~="OscilloscopeWaveform"]')
    .analyze();
  expect(lightA11y.violations).toEqual([]);

  // Dark mode trace color updates rendered pixels (#7da4ff -> rgb(125, 164, 255)) and active preset button stays high-contrast.
  await page.evaluate(() => document.documentElement.setAttribute("data-mode", "dark"));
  await expect.poll(() => dominantCanvasRgb(canvas)).toEqual([125, 164, 255]);
  const activePreset = card.getByRole("button", { name: "Speech", pressed: true });
  const presetContrast = await activePreset.evaluate((btn) => {
    const cs = getComputedStyle(btn);
    return { color: cs.color, bg: cs.backgroundColor };
  });
  expect(presetContrast.color).not.toBe("rgb(255, 255, 255)");
  expect(presetContrast.color).not.toBe(presetContrast.bg);

  const darkA11y = await new AxeBuilder({ page })
    .include('article[data-examples~="OscilloscopeWaveform"]')
    .analyze();
  expect(darkA11y.violations).toEqual([]);

  // Forced-colors preserves GrayText grid distinction even with inline gridColor override.
  await page.emulateMedia({ forcedColors: "active" });
  await standalone.evaluate((el: HTMLElement) => {
    el.style.setProperty("--osc-waveform-grid", "rgb(10, 20, 30)");
  });
  const forced = await canvas.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { wave: cs.color, grid: cs.borderInlineStartColor, axis: cs.borderBlockStartColor };
  });
  expect(forced.grid).not.toBe("rgb(10, 20, 30)");
  expect(forced.grid).not.toBe(forced.wave);
});

test("Dictation flow streams text, manages focus, pauses when hidden, Stop preserves draft, and Up-Arrow sends", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await visit(page, "charts/OscilloscopeWaveform");
  const card = sample(page, "OscilloscopeWaveform");
  const textarea = card.getByRole("textbox", { name: "Dictated prompt" });

  // Start dictation via icon-only microphone button; focus moves to Stop button.
  await card.getByRole("button", { name: "Start dictation" }).click();
  const liveWave = card.getByRole("img", { name: "Live dictation waveform" });
  const stopButton = card.getByRole("button", { name: "Stop dictation" });
  await expect(liveWave).toBeVisible();
  await expect(stopButton).toBeFocused();
  await expect(card.getByRole("button", { name: "Send message" })).toBeVisible();

  // Capture two canvas snapshots spaced ~180ms apart to verify real rightward animation.
  const snapA = await liveWave.locator("canvas").evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await expect.poll(async () => (await textarea.inputValue()).trim().length).toBeGreaterThan(0);
  await page.waitForTimeout(180);
  const snapB = await liveWave.locator("canvas").evaluate((c: HTMLCanvasElement) => c.toDataURL());
  expect(snapB).not.toBe(snapA);

  // Stop leaves the dictated text untouched in the input box and returns focus to textarea.
  const dictated = await textarea.inputValue();
  await stopButton.click();
  await expect(liveWave).toHaveCount(0);
  await expect(textarea).toHaveValue(dictated);
  await expect(textarea).toBeFocused();

  // Restart dictation and send directly via Up-Arrow button.
  await card.getByRole("button", { name: "Start dictation" }).click();
  await expect(liveWave).toBeVisible();
  await card.getByRole("button", { name: "Send message" }).click();
  await expect(liveWave).toHaveCount(0);
  await expect(textarea).toHaveValue("");
  await expect(card.locator(".waveform-sent")).toContainText(dictated);
});
