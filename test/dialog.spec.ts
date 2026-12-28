import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { AxeBuilder } from "@axe-core/playwright";
import { build } from "vite";
import { expect, test } from "./helpers";

const entryId = "\0osc-dialog-harness.js";
const harnessSource = `
import { createElement as h, StrictMode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Input, TooltipProvider } from "@cloudflare/kumo";
import { Dialog } from "oscilloscope/dialog";
import "oscilloscope/styles.css";

function Harness() {
  const [mode, setMode] = useState(null);
  const [locked, setLocked] = useState(true);
  const [transientVisible, setTransientVisible] = useState(true);
  const [finalCalls, setFinalCalls] = useState(0);
  const inputRef = useRef(null);
  const missingRef = useRef(null);
  const fallbackRef = useRef(null);
  const imperativeRef = useRef(null);

  const close = () => setMode(null);

  return h(
    TooltipProvider,
    null,
    h(
      "main",
      { style: { padding: 48, display: "flex", flexWrap: "wrap", gap: 8 } },
      h(Button, { onClick: () => setMode("footer") }, "Open footer"),
      h(
        Button,
        {
          onClick: () => {
            setLocked(true);
            setMode("locked");
          },
        },
        "Open locked",
      ),
      transientVisible &&
        h(
          Button,
          {
            onClick: () => {
              setTransientVisible(false);
              setMode("focus");
            },
          },
          "Transient opener",
        ),
      h(Button, { ref: fallbackRef }, "Fallback target"),
      h(Button, { ref: imperativeRef }, "Imperative target"),
      h(Button, { onClick: () => setMode("null-final") }, "Persistent opener"),
      h(Button, { onClick: () => setMode("imperative-final") }, "Open imperative"),
      h(Button, { onClick: () => setMode("missing-initial") }, "Open missing initial"),
      h("output", { "data-test": "final-calls" }, String(finalCalls)),
    ),
    h(
      Dialog,
      {
        open: mode === "footer",
        onClose: close,
        title: "Long capture",
        width: 420,
        footer: h(
          "div",
          { style: { display: "flex", gap: 8 } },
          h(Button, { onClick: close }, "Cancel"),
          h(Button, { variant: "primary", onClick: close }, "Apply"),
        ),
      },
      h(
        "div",
        { style: { display: "grid", gap: 12 } },
        h(Button, { size: "sm", onClick: () => {} }, "Inspect sample"),
        Array.from({ length: 40 }, (_, i) => h("p", { key: i }, "Sample row " + (i + 1))),
      ),
    ),
    h(
      Dialog,
      {
        open: mode === "locked",
        onClose: close,
        title: "Saving capture",
        width: 360,
        dismissDisabled: locked,
        footer: h(Button, { onClick: () => setLocked((value) => !value) }, locked ? "Unlock" : "Lock"),
      },
      h("p", null, "Writing trace data to storage."),
    ),
    h(
      Dialog,
      {
        open: mode === "focus",
        onClose: close,
        title: "Rename capture",
        width: 360,
        initialFocus: inputRef,
        finalFocus: () => {
          setFinalCalls((n) => n + 1);
          return fallbackRef.current;
        },
      },
      h(Input, { ref: inputRef, label: "Filename", defaultValue: "capture-04.csv" }),
    ),
    h(
      Dialog,
      {
        open: mode === "null-final",
        onClose: close,
        title: "Null final focus",
        width: 360,
        finalFocus: () => null,
      },
      h("p", null, "Native opener focus stays intact."),
    ),
    h(
      Dialog,
      {
        open: mode === "imperative-final",
        onClose: close,
        title: "Imperative final focus",
        width: 360,
        finalFocus: () => {
          imperativeRef.current?.focus();
        },
      },
      h("p", null, "Focus moves imperatively."),
    ),
    h(
      Dialog,
      {
        open: mode === "missing-initial",
        onClose: close,
        title: "Missing initial target",
        width: 360,
        initialFocus: missingRef,
      },
      h("p", null, "Heading receives focus when initialFocus is null."),
    ),
  );
}

createRoot(document.getElementById("root")).render(h(StrictMode, null, h(Harness)));
`;

let server: Server;
let url = "";

test.beforeAll(async () => {
  const result = await build({
    configFile: false,
    logLevel: "error",
    plugins: [
      {
        name: "osc-dialog-harness",
        resolveId(id) {
          if (id === entryId) return entryId;
        },
        load(id) {
          if (id === entryId) return harnessSource;
        },
      },
    ],
    build: {
      write: false,
      assetsInlineLimit: 0,
      rolldownOptions: { input: entryId },
    },
  });
  const output = Array.isArray(result) ? result[0]!.output : "output" in result ? result.output : [];
  const files = new Map<string, { body: string | Uint8Array; type: string }>();
  let jsFile = "";
  let cssFile = "";
  for (const item of output) {
    if (item.type === "chunk" && item.isEntry) {
      jsFile = "/" + item.fileName;
      files.set(jsFile, { body: item.code, type: "application/javascript; charset=utf-8" });
    } else if (item.type === "chunk") {
      files.set("/" + item.fileName, {
        body: item.code,
        type: "application/javascript; charset=utf-8",
      });
    } else if (item.type === "asset") {
      const type = item.fileName.endsWith(".css")
        ? "text/css; charset=utf-8"
        : item.fileName.endsWith(".woff2")
          ? "font/woff2"
          : "application/octet-stream";
      if (item.fileName.endsWith(".css")) cssFile = "/" + item.fileName;
      files.set("/" + item.fileName, { body: item.source, type });
    }
  }
  const html = `<!doctype html>
<html lang="en" data-theme="oscilloscope">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Dialog test</title>
    <link rel="icon" href="data:," />
    <link rel="stylesheet" href="${cssFile}" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="${jsFile}"></script>
  </body>
</html>`;
  server = createServer((req, res) => {
    const path = (req.url ?? "/").split("?")[0] ?? "/";
    if (path === "/" || path === "/index.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }
    const asset = files.get(path);
    if (!asset) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { "content-type": asset.type });
    res.end(asset.body);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  url = "http://127.0.0.1:" + port;
});

test.afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test("dialog footer stays fixed while the body scrolls and passes WCAG checks", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 480 });
  await page.goto(url);
  await page.getByRole("button", { name: "Open footer" }).click();
  const dialog = page.getByRole("dialog");
  const body = dialog.locator(".osc-dialog-body");
  const footer = dialog.locator(".osc-dialog-footer");
  await expect(footer).toBeVisible();
  await expect(footer).toHaveCSS("border-top-width", "1px");
  await expect(body.locator(".osc-dialog-footer")).toHaveCount(0);

  const before = await footer.boundingBox();
  const scrolled = await body.evaluate((el) => {
    el.scrollTop = 240;
    return el.scrollTop;
  });
  expect(scrolled).toBeGreaterThan(0);
  expect(await footer.boundingBox()).toEqual(before);

  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(audit.violations.map((v) => v.id)).toEqual([]);
});

test("dismissDisabled blocks Escape, backdrop click and close button until cleared", async ({
  page,
}) => {
  await page.goto(url);
  await page.getByRole("button", { name: "Open locked" }).click();
  const dialog = page.getByRole("dialog");
  const close = dialog.getByRole("button", { name: "Close", exact: true });

  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("closedby", "none");
  await expect(close).toBeDisabled();
  await expect(page.getByText("Close (Esc)", { exact: true })).toHaveCount(0);

  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await page.mouse.click(2, 2);
  await expect(dialog).toBeVisible();

  await dialog.getByRole("button", { name: "Unlock" }).click();
  await expect(dialog).toHaveAttribute("closedby", "any");
  await expect(close).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("initialFocus and finalFocus manage focus cleanly under Strict Mode", async ({
  page,
  isMobile,
}) => {
  await page.goto(url);
  await page.getByRole("button", { name: "Transient opener" }).click();
  const dialog = page.getByRole("dialog");
  const filename = dialog.getByRole("textbox", { name: "Filename" });

  await expect(filename).toBeFocused();
  await expect(page.getByText("Close (Esc)", { exact: true })).toHaveCount(0);
  await expect(page.locator('[data-test="final-calls"]')).toHaveText("0");

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.locator('[data-test="final-calls"]')).toHaveText("1");
  await expect(page.getByRole("button", { name: "Fallback target" })).toBeFocused();

  await page.getByRole("button", { name: "Open missing initial" }).click();
  await expect(dialog.getByRole("heading")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  const persistent = page.getByRole("button", { name: "Persistent opener" });
  await persistent.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  if (!isMobile) await expect(persistent).toBeFocused();

  await page.getByRole("button", { name: "Open imperative" }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Imperative target" })).toBeFocused();
});

test("non-closedBy backdrop fallback ignores drags from inside the dialog", async ({ page }) => {
  await page.addInitScript(() => {
    delete (HTMLDialogElement.prototype as { closedBy?: unknown }).closedBy;
  });
  await page.goto(url);
  await page.getByRole("button", { name: "Open footer" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // Remove the HTML attribute too so native light-dismiss cannot mask the JS fallback.
  await dialog.evaluate((el) => el.removeAttribute("closedby"));

  const rect = await dialog.boundingBox();
  if (!rect) throw new Error("Missing dialog bounds");

  // Pointer drag starting in the body and ending on the backdrop must not close.
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(2, 2);
  await page.mouse.up();
  await expect(dialog).toBeVisible();
  await page.evaluate(() => window.getSelection()?.removeAllRanges());

  // Pointer drag starting on the 5px dialog frame and ending on the backdrop must not close.
  await page.mouse.move(rect.x + 2, rect.y + 2);
  await page.mouse.down();
  await page.mouse.move(2, 2);
  await page.mouse.up();
  await expect(dialog).toBeVisible();

  // Pointer drag starting on the backdrop and ending inside the dialog must not close.
  await page.mouse.move(2, 2);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.up();
  await expect(dialog).toBeVisible();

  // A true backdrop click closes the dialog via the JS fallback.
  await page.mouse.click(2, 2);
  await expect(dialog).toBeHidden();

  // With dismissDisabled on the fallback path, backdrop click stays blocked.
  await page.getByRole("button", { name: "Open locked" }).click();
  await expect(dialog).toBeVisible();
  await dialog.evaluate((el) => el.removeAttribute("closedby"));
  await page.mouse.click(2, 2);
  await expect(dialog).toBeVisible();
});
