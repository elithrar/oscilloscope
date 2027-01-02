import type { FileOptions, SupportedLanguages, ThemeTypes, ThemesType } from "@pierre/diffs";

/**
 * Default light/dark Pierre/Shiki theme pair tuned to maintain >= 4.5:1 WCAG AA
 * contrast against Oscilloscope's warm light paper (#f5f4ed) and dark surface (#161714).
 */
export const OSCILLOSCOPE_CODE_THEME: ThemesType = Object.freeze({
  light: "github-light-default",
  dark: "github-dark-default",
});

/**
 * Shadow-DOM CSS injected into @pierre/diffs to match Oscilloscope typography,
 * recessed paper surfaces, WCAG AA line numbers, square geometry, and forced-colors.
 */
export const OSCILLOSCOPE_CODE_CSS = `
:host {
  --diffs-font-family: var(--osc-mono, "Fira Mono", "SFMono-Regular", Consolas, monospace);
  --diffs-header-font-family: var(--osc-mono, "Fira Mono", "SFMono-Regular", Consolas, monospace);
  --diffs-font-size: var(--osc-code-font-size, var(--osc-label, 0.75rem));
  --diffs-line-height: var(--osc-code-line-height, 1.55);
  --diffs-light-bg: #f5f4ed;
  --diffs-dark-bg: #161714;
  --diffs-light: #20231f;
  --diffs-dark: #f5f4ed;
  --diffs-fg-number-override: light-dark(#595b52, #c5c6bb);
  --diffs-bg-hover-override: light-dark(#fdfcf6, #252622);
}
[data-file] {
  padding-block: 0.5rem;
  font-variant-ligatures: none;
  border-radius: 0;
}
[data-code] {
  font-variant-ligatures: none;
}
[data-code]:focus-visible {
  outline: 2px solid var(--osc-focus, light-dark(#143dcd, #ffdf72));
  outline-offset: -3px;
}
[data-line] {
  cursor: text;
}
@media (forced-colors: active) {
  :host {
    --diffs-light-bg: Canvas;
    --diffs-dark-bg: Canvas;
    --diffs-light: CanvasText;
    --diffs-dark: CanvasText;
    --diffs-fg-number-override: GrayText;
  }
  [data-code]:focus-visible {
    outline-color: Highlight;
  }
}
`.trim();

const SYSTEM_COLOR_SCHEME_CSS = ":host { color-scheme: inherit; }";

export interface OscilloscopeCodeOptionOverrides<LAnnotation = undefined, Caret = undefined> {
  showLineNumbers?: boolean;
  overflow?: "scroll" | "wrap";
  theme?: ThemesType;
  themeType?: ThemeTypes;
  options?: FileOptions<LAnnotation, Caret>;
}

/** Infer a default filename so @pierre/diffs can identify language grammars reliably. */
export function inferCodeFilename(
  filename: string | undefined,
  lang: SupportedLanguages | undefined,
): string {
  if (filename && filename.trim().length > 0) return filename;
  if (lang) return `snippet.${lang}`;
  return "snippet.txt";
}

/**
 * Build @pierre/diffs FileOptions configured with Oscilloscope's theme tokens,
 * typography, square framing, and inherited light/dark color-scheme support.
 */
export function createCodeOptions<LAnnotation = undefined, Caret = undefined>({
  showLineNumbers = true,
  overflow = "scroll",
  theme = OSCILLOSCOPE_CODE_THEME,
  themeType = "system",
  options,
}: OscilloscopeCodeOptionOverrides<LAnnotation, Caret> = {}): FileOptions<LAnnotation, Caret> {
  const effectiveThemeType = options?.themeType ?? themeType;
  const cssParts = [
    OSCILLOSCOPE_CODE_CSS,
    effectiveThemeType === "system" ? SYSTEM_COLOR_SCHEME_CSS : "",
    options?.unsafeCSS ?? "",
  ].filter(Boolean);

  return {
    theme,
    themeType: effectiveThemeType,
    disableFileHeader: true,
    disableLineNumbers: !showLineNumbers,
    overflow,
    ...options,
    unsafeCSS: cssParts.join("\n"),
  };
}
