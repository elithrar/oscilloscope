import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "vite";

// Bundle the files a GitHub install receives. The demo can see files left out of the package.
const project = process.cwd();
const temp = mkdtempSync(join(tmpdir(), "oscilloscope-consumer-"));
try {
  const app = join(temp, "app");
  const installed = join(app, "node_modules", "oscilloscope");
  mkdirSync(installed, { recursive: true });
  // Use the locked dependencies without downloading a second copy.
  symlinkSync(resolve("node_modules"), join(temp, "node_modules"), "junction");
  const archive = execFileSync(
    "npm",
    ["pack", "--silent", "--ignore-scripts", "--pack-destination", temp],
    {
      encoding: "utf8",
    },
  ).trim();
  execFileSync("tar", ["-xzf", join(temp, archive), "--strip-components", "1", "-C", installed]);

  // CSS fallback resolution must not find unpackaged files in the checkout.
  process.chdir(app);
  execFileSync(process.execPath, [
    "--input-type=module",
    "-e",
    'import { AboutDialog, Dialog } from "oscilloscope/dialog"; import { Waveform } from "oscilloscope/waveform"; import { CodeBlock } from "oscilloscope/code"; import { preloadCodeBlock, renderCodeBlockHTML } from "oscilloscope/code/ssr"; import assert from "node:assert/strict"; assert.equal(typeof Dialog, "function"); assert.equal(typeof AboutDialog, "function"); assert.equal(typeof Waveform, "function"); assert.equal(typeof CodeBlock, "function"); assert.equal(typeof preloadCodeBlock, "function"); assert.equal(typeof renderCodeBlockHTML, "function");',
  ]);
  const entry = join(app, "entry.js");
  for (const imports of [
    ["oscilloscope/styles.css"],
    ["@cloudflare/kumo/styles/standalone", "oscilloscope/theme.css"],
  ]) {
    writeFileSync(entry, imports.map((name) => `import "${name}";`).join("\n"));
    const result = await build({
      root: app,
      configFile: false,
      logLevel: "error",
      build: { write: false, rolldownOptions: { input: entry } },
    });
    const assets = result.output.filter(
      (item) => item.type === "asset" && item.fileName.endsWith(".css"),
    );
    const css = assets.map((asset) => asset.source).join("\n");
    assert.ok(
      /--color-kumo-brand:\s*var\(--osc-blue\)/.test(css),
      "Missing theme in " + imports.join(" + "),
    );
    assert.ok(
      /\.osc-about-dialog/.test(css) && /\.osc-about-logo-plate/.test(css),
      "Missing AboutDialog styles in " + imports.join(" + "),
    );
    assert.ok(
      /--osc-waveform-bg/.test(css) && /\.osc-waveform/.test(css),
      "Missing waveform styles in " + imports.join(" + "),
    );
    assert.ok(
      /--osc-code-bg/.test(css) && /\.osc-code/.test(css),
      "Missing code styles in " + imports.join(" + "),
    );
  }
} finally {
  process.chdir(project);
  rmSync(temp, { recursive: true, force: true });
}
