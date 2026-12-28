import { expect, test as base, type Page } from "@playwright/test";

const test = base.extend({
  page: async ({ page }, use) => {
    await use(page);
    const errors = await page.pageErrors();
    expect(errors.map((e) => e.message)).toEqual([]);
    const consoleErrors = (await page.consoleMessages()).filter((m) => m.type() === "error");
    expect(consoleErrors.map((m) => m.text())).toEqual([]);
  },
});

export { expect, test };

export const sample = (page: Page, name: string) =>
  page.locator('article[data-examples~="' + name + '"]');

export async function visit(page: Page, group?: string) {
  await page.goto(group ? "/#components/" + group : "/");
  await expect(page.locator(group ? ".sheet" : ".scope")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

export async function group(page: Page, id: string) {
  await page.evaluate((name) => window.location.assign("#components/" + name), id);
  await expect(page.locator('.rail nav a[aria-current="page"]')).toHaveAttribute(
    "href",
    "#components/" + id,
  );
  await expect(page.locator(".pending")).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
}

export async function stubClipboard(page: Page) {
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
}

export async function contained(page: Page) {
  const overflow = await page.evaluate(() => {
    const els = document.querySelectorAll<HTMLElement>(
      "html,.case,.mast,.mast h1,.mast [role='tablist'],.scope-header,.legend,.bench,.timebase .truncate," +
        ".channels th,.channels td,.channels .truncate,.channels input[type='number']," +
        ".sheet,article[data-examples],[role='dialog'],[role='menu']",
    );
    return [...els]
      .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
      .map((el) => [el.dataset.examples ?? el.className, el.scrollWidth - el.clientWidth]);
  });
  expect(overflow).toEqual([]);
}
