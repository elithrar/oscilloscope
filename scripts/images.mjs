import { chromium } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
import { preview } from "vite";

// Capture real components, with locally served fonts.
const browser = await chromium.launch();
try {
  const social = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  await social.goto(new URL("../public/social.svg", import.meta.url).href);
  const font = import.meta.resolve("@fontsource/fira-mono/files/fira-mono-latin-500-normal.woff2");
  await social.evaluate(
    async (data) => {
      const face = new FontFace("Fira Mono", `url(data:font/woff2;base64,${data})`, { weight: "500" });
      document.fonts.add(await face.load());
      await document.fonts.ready;
    },
    await readFile(new URL(font), "base64"),
  );
  await social.screenshot({ path: "public/social.png" });
  await social.close();

  const server = await preview({ preview: { host: "127.0.0.1", port: 4290 } });
  try {
    await mkdir("docs/screenshots", { recursive: true });
    const page = await browser.newPage({
      viewport: { width: 1240, height: 830 },
      deviceScaleFactor: 2,
      reducedMotion: "reduce",
    });
    const [url] = server.resolvedUrls.local;
    await page.goto(url);
    const loaded = async () => {
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
    };
    await page.locator(".channels").waitFor();
    await loaded();
    await page.screenshot({ path: "docs/screenshots/instrument.png", animations: "disabled" });
    await page.getByRole("tab", { name: "Components" }).click();
    for (const name of ["Radio", "Slider"]) {
      const example = page.locator('[data-examples="' + name + '"]');
      await example.waitFor();
      if (name === "Slider") await page.getByRole("button", { name: "Dark mode" }).click();
      await loaded();
      await example.screenshot({
        path: "docs/screenshots/" + name.toLowerCase() + ".png",
        animations: "disabled",
      });
    }
  } finally {
    await server.close();
  }
} finally {
  await browser.close();
}
