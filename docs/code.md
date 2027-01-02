# Code Blocks (`@pierre/diffs`)

Oscilloscope provides optional `@pierre/diffs` syntax-highlighting support for both React apps (`oscilloscope/code`) and zero-JS SSR/static sites such as Astro (`oscilloscope/code/ssr`).

Install `@pierre/diffs` alongside Oscilloscope:

```sh
npm install @pierre/diffs
```

## React (`oscilloscope/code`)

`CodeBlock` renders `@pierre/diffs/react`'s `<File />` inside an Oscilloscope `.osc-code` frame, automatically syncing light and dark modes with `<html data-mode="dark">` and `prefers-color-scheme`.

```tsx
import { CodeBlock } from "oscilloscope/code";
import "oscilloscope/styles.css";

export function Snippet({ source }: { source: string }) {
  return <CodeBlock filename="weir.jsonc" lang="jsonc" code={source} showHeader showCopyButton />;
}
```

Pass `prerenderedHTML` from `preloadCodeBlock()` for zero-flash SSR hydration.

## Static & SSR (`oscilloscope/code/ssr`)

`oscilloscope/code/ssr` has no React dependency and uses `@pierre/diffs/ssr` (`preloadFile`) to emit Declarative Shadow DOM (`<template shadowrootmode="open">`) with zero client-side JavaScript. By default, `themeType: "system"` injects `:host { color-scheme: inherit; }`, so the rendered block follows Oscilloscope's `data-mode="dark"` attribute and `@media (prefers-color-scheme: dark)` automatically.

```astro
---
import { renderCodeBlockHTML } from "oscilloscope/code/ssr";

const html = await renderCodeBlockHTML({
  filename: "weir.jsonc",
  lang: "jsonc",
  code,
  showLineNumbers: true,
});
---

<Fragment set:html={html} />
```

Need custom wrapper markup or React hydration? Call `preloadCodeBlock()` instead to get `{ prerenderedHTML, html, file, options }`.

## Customizing themes and tokens

By default, Oscilloscope selects `github-light-default` / `github-dark-default` (`OSCILLOSCOPE_CODE_THEME`) so syntax tokens maintain WCAG AA contrast on Oscilloscope's warm light paper (`#f5f4ed`) and dark surface (`#161714`). Pass any `@pierre/diffs` theme pair via `theme={{ light: "pierre-light", dark: "pierre-dark" }}` or compose `createCodeOptions()` directly with `<FileDiff />` / `<MultiFileDiff />`.

Override surface or sizing tokens with CSS custom properties:

```css
.custom-code {
  --osc-code-bg: var(--osc-shade);
  --osc-code-font-size: 0.8125rem;
  --osc-code-line-height: 1.6;
}
```

## Props (`CodeBlock`)

| Prop                | Type                                      | Default                     | Description                                                                 |
| ------------------- | ----------------------------------------- | --------------------------- | --------------------------------------------------------------------------- |
| `code`              | `string`                                  | —                           | Source code string to highlight.                                            |
| `lang`              | `SupportedLanguages`                      | inferred from `filename`    | Grammar name passed to `@pierre/diffs`.                                     |
| `filename`          | `string`                                  | `snippet.<lang>`            | Shown when `showHeader` is `true` and used for language inference.          |
| `showHeader`        | `boolean`                                 | `false`                     | Renders the Oscilloscope header bar with the filename.                      |
| `showLineNumbers`   | `boolean`                                 | `true`                      | Shows line numbers in the gutter.                                           |
| `showCopyButton`    | `boolean`                                 | `false`                     | Renders a copy-to-clipboard button.                                         |
| `copyLabel`         | `string`                                  | `Copy code` / `Copy <file>` | Accessible label for the copy button.                                       |
| `overflow`          | `"scroll" \| "wrap"`                      | `"scroll"`                  | Horizontal overflow behavior.                                               |
| `theme`             | `ThemesType`                              | `OSCILLOSCOPE_CODE_THEME`   | Light/dark theme names passed to `@pierre/diffs`.                           |
| `themeType`         | `"auto" \| "system" \| "light" \| "dark"` | `"auto"`                    | `"auto"` tracks Oscilloscope `data-mode="dark"` and `prefers-color-scheme`. |
| `prerenderedHTML`   | `string`                                  | —                           | Optional SSR HTML from `preloadCodeBlock()` for zero-flash hydration.       |
| `disableWorkerPool` | `boolean`                                 | `false`                     | Forwarded to `@pierre/diffs/react` `<File />`.                              |
| `options`           | `FileOptions`                             | —                           | Extra `@pierre/diffs` options merged with Oscilloscope defaults.            |
| `id`                | `string`                                  | —                           | Element ID on `.osc-code`.                                                  |
| `className`         | `string`                                  | —                           | Appended to `.osc-code`.                                                    |
| `style`             | `CSSProperties`                           | —                           | Inline style overrides on `.osc-code`.                                      |

See the interactive example in the catalogue under **Text & code → Oscilloscope CodeBlock**.
