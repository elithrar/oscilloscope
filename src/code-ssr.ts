import { preloadFile } from "@pierre/diffs/ssr";
import type {
  FileContents,
  FileOptions,
  SupportedLanguages,
  ThemeTypes,
  ThemesType,
} from "@pierre/diffs";
import {
  OSCILLOSCOPE_CODE_CSS,
  OSCILLOSCOPE_CODE_THEME,
  createCodeOptions,
  inferCodeFilename,
} from "./code-options.js";

export { OSCILLOSCOPE_CODE_CSS, OSCILLOSCOPE_CODE_THEME, createCodeOptions };

export interface PreloadCodeBlockOptions {
  /** Source code string to highlight on the server or at build time. */
  code: string;
  /** Language grammar name for @pierre/diffs (or inferred from `filename`). */
  lang?: SupportedLanguages;
  /** Filename shown in the optional header and used to infer language when `lang` is omitted. */
  filename?: string;
  /** Include the Oscilloscope header bar in `html`. Defaults to false. */
  showHeader?: boolean;
  /** Show line numbers in the gutter. Defaults to true. */
  showLineNumbers?: boolean;
  /** Horizontal overflow behavior. Defaults to "scroll". */
  overflow?: "scroll" | "wrap";
  /** Light and dark theme names passed to @pierre/diffs. */
  theme?: ThemesType;
  /** Color mode passed to @pierre/diffs. Defaults to `"system"`, inheriting Oscilloscope's `color-scheme`. */
  themeType?: ThemeTypes;
  /** Additional @pierre/diffs FileOptions merged with Oscilloscope defaults. */
  options?: FileOptions<undefined, undefined>;
  /** Extra CSS classes appended to `.osc-code` in the returned `html` snippet. */
  className?: string;
}

export interface PreloadedCodeBlockResult {
  file: FileContents;
  options: FileOptions<undefined, undefined>;
  /** Declarative Shadow DOM inner HTML suitable for `<template shadowrootmode="open">` or `<CodeBlock prerenderedHTML={...} />`. */
  prerenderedHTML: string;
  /** Complete zero-JS `.osc-code` HTML fragment using Declarative Shadow DOM. */
  html: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Highlight a code block at build time or on the server with `@pierre/diffs/ssr`,
 * styled to match Oscilloscope's tokens and light/dark `color-scheme`.
 */
export async function preloadCodeBlock({
  code,
  lang,
  filename,
  showHeader = false,
  showLineNumbers = true,
  overflow = "scroll",
  theme = OSCILLOSCOPE_CODE_THEME,
  themeType = "system",
  options,
  className,
}: PreloadCodeBlockOptions): Promise<PreloadedCodeBlockResult> {
  const resolvedName = inferCodeFilename(filename, lang);
  const file: FileContents = {
    name: resolvedName,
    contents: code,
    ...(lang ? { lang } : null),
  };
  const pierreOptions = createCodeOptions({
    showLineNumbers,
    overflow,
    theme,
    themeType,
    options,
  });

  const { prerenderedHTML: rawPrerenderedHTML } = await preloadFile({
    file,
    options: pierreOptions,
  });

  const prerenderedHTML =
    overflow === "scroll"
      ? rawPrerenderedHTML.replace(
          /<code data-code=""(?![^>]*\btabindex=)/g,
          '<code data-code="" tabindex="0"',
        )
      : rawPrerenderedHTML;

  const rootClass = className ? `osc-code ${escapeHtml(className)}` : "osc-code";
  const headerHtml = showHeader
    ? `<div class="osc-code-header"><span class="osc-code-filename">${escapeHtml(resolvedName)}</span></div>`
    : "";
  const html = `<div class="${rootClass}">${headerHtml}<div class="osc-code-body"><diffs-container><template shadowrootmode="open">${prerenderedHTML}</template></diffs-container></div></div>`;

  return {
    file,
    options: pierreOptions,
    prerenderedHTML,
    html,
  };
}

/** Convenience wrapper returning the ready-to-embed zero-JS Declarative Shadow DOM HTML string. */
export async function renderCodeBlockHTML(options: PreloadCodeBlockOptions): Promise<string> {
  const { html } = await preloadCodeBlock(options);
  return html;
}
