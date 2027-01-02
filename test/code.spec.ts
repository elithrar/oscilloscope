import { AxeBuilder } from "@axe-core/playwright";
import { contained, expect, sample, stubClipboard, test, visit } from "./helpers";

test("OscilloscopeCodeBlock renders @pierre/diffs syntax tokens, controls, copy, and light/dark sync", async ({
  page,
}) => {
  await visit(page, "type/OscilloscopeCodeBlock");
  const card = sample(page, "OscilloscopeCodeBlock");
  await expect(card).toBeVisible();

  const block = card.locator(".osc-code").first();
  await expect(block).toBeVisible();
  await expect(block).toHaveAttribute("data-osc-code-theme", "light");

  // Wait for @pierre/diffs Shadow DOM to highlight the TSX sample.
  const host = block.locator("diffs-container");
  await expect(host).toBeVisible();
  await expect
    .poll(() =>
      host.evaluate((el) => {
        const root = el.shadowRoot;
        if (!root) return 0;
        return root.querySelectorAll("[data-line] span").length;
      }),
    )
    .toBeGreaterThan(5);

  // Header shows filename and square geometry is preserved.
  await expect(block.locator(".osc-code-filename")).toHaveText("Trigger.tsx");
  await expect(block).toHaveCSS("border-top-left-radius", "0px");

  // Switch to JSONC sample and verify content + filename update.
  await card.getByRole("button", { name: "JSONC" }).click();
  await expect(block.locator(".osc-code-filename")).toHaveText("capture.jsonc");
  await expect
    .poll(() => host.evaluate((el) => el.shadowRoot?.textContent ?? ""))
    .toContain("sample_rate_hz");

  // Toggle line numbers off and back on.
  await card.getByRole("button", { name: "Line numbers" }).click();
  await expect
    .poll(() =>
      host.evaluate((el) =>
        el.shadowRoot?.querySelector("[data-file]")?.hasAttribute("data-disable-line-numbers"),
      ),
    )
    .toBe(true);
  await card.getByRole("button", { name: "Line numbers" }).click();
  await expect
    .poll(() =>
      host.evaluate((el) =>
        el.shadowRoot?.querySelector("[data-file]")?.hasAttribute("data-disable-line-numbers"),
      ),
    )
    .toBe(false);

  // Copy button copies raw code and updates accessible label.
  await stubClipboard(page);
  const copyBtn = block.getByRole("button", { name: "Copy capture.jsonc" });
  await copyBtn.click();
  await expect(page.locator("body")).toHaveAttribute("data-copied", /sample_rate_hz/);
  await expect(block.getByRole("button", { name: "capture.jsonc copied" })).toBeVisible();

  // Toggle header off -> floating copy button stays accessible.
  await card.getByRole("button", { name: "Header" }).click();
  await expect(block.locator(".osc-code-header")).toHaveCount(0);
  await expect(block.locator(".osc-code-copy-floating")).toBeVisible();
  await card.getByRole("button", { name: "Header" }).click();
  await expect(block.locator(".osc-code-header")).toBeVisible();

  // Usage section shows React, Astro / SSR, and direct Pierre FileDiff usage.
  const usageBlock = card.locator(".osc-code").nth(1);
  await expect(usageBlock.locator(".osc-code-filename")).toHaveText("Example.tsx");
  await card.getByRole("button", { name: "Astro / SSR" }).click();
  await expect(usageBlock.locator(".osc-code-filename")).toHaveText("CodeBlock.astro");
  await expect
    .poll(() => usageBlock.locator("diffs-container").evaluate((el) => el.shadowRoot?.textContent ?? ""))
    .toContain("oscilloscope/code/ssr");
  await card.getByRole("button", { name: "Pierre FileDiff" }).click();
  await expect(usageBlock.locator(".osc-code-filename")).toHaveText("DiffView.tsx");
  await expect
    .poll(() => usageBlock.locator("diffs-container").evaluate((el) => el.shadowRoot?.textContent ?? ""))
    .toContain("createCodeOptions");

  // Props and CSS token reference tables render cleanly.
  await expect(card.getByRole("table", { name: "CodeBlock props" }).locator("tbody tr")).toHaveCount(13);
  await expect(
    card.getByRole("table", { name: "CodeBlock CSS tokens" }).locator("tbody tr"),
  ).toHaveCount(3);

  // Light mode containment + WCAG 2.2 AA accessibility check.
  await contained(page);
  const lightA11y = await new AxeBuilder({ page })
    .include('article[data-examples~="OscilloscopeCodeBlock"]')
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(lightA11y.violations).toEqual([]);

  // Dark mode switches @pierre/diffs theme and passes WCAG 2.2 AA.
  await page.evaluate(() => document.documentElement.setAttribute("data-mode", "dark"));
  await expect(block).toHaveAttribute("data-osc-code-theme", "dark");
  await expect(usageBlock).toHaveAttribute("data-osc-code-theme", "dark");
  await expect
    .poll(() =>
      host.evaluate((el) => {
        const pre = el.shadowRoot?.querySelector("[data-file]");
        return pre ? getComputedStyle(pre).backgroundColor : "";
      }),
    )
    .toBe("rgb(22, 23, 20)");

  const darkA11y = await new AxeBuilder({ page })
    .include('article[data-examples~="OscilloscopeCodeBlock"]')
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(darkA11y.violations).toEqual([]);
});
