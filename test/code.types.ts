import { createElement } from "react";
import {
  CodeBlock,
  OSCILLOSCOPE_CODE_CSS,
  OSCILLOSCOPE_CODE_THEME,
  createCodeOptions,
  type CodeBlockProps,
} from "oscilloscope/code";
import {
  preloadCodeBlock,
  renderCodeBlockHTML,
  type PreloadCodeBlockOptions,
} from "oscilloscope/code/ssr";

const base = {
  code: "const gain = 1;",
  lang: "ts",
  filename: "gain.ts",
  showHeader: true,
  showLineNumbers: true,
  showCopyButton: true,
  overflow: "scroll",
  theme: OSCILLOSCOPE_CODE_THEME,
  themeType: "auto",
} satisfies CodeBlockProps;

createElement(CodeBlock, { code: "echo hi" });
createElement(CodeBlock, base);
createElement(CodeBlock, { code: "{}", lang: "jsonc", themeType: "dark", prerenderedHTML: "" });
createCodeOptions({ showLineNumbers: false, overflow: "wrap" });
void OSCILLOSCOPE_CODE_CSS;

const ssrOpts = {
  code: '{"ok": true}',
  lang: "jsonc",
  filename: "config.jsonc",
  showHeader: true,
  showLineNumbers: true,
  themeType: "system",
} satisfies PreloadCodeBlockOptions;

void preloadCodeBlock(ssrOpts);
void renderCodeBlockHTML(ssrOpts);

// @ts-expect-error code is required.
createElement(CodeBlock, { lang: "ts" });
// @ts-expect-error overflow must be "scroll" or "wrap".
createElement(CodeBlock, { code: "const x = 1;", overflow: "hidden" });
// @ts-expect-error themeType must be auto, system, light, or dark.
createElement(CodeBlock, { code: "const x = 1;", themeType: "sepia" });
