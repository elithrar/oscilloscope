"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Button } from "@cloudflare/kumo";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { File } from "@pierre/diffs/react";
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

export type CodeThemeMode = "auto" | ThemeTypes;

export interface CodeBlockProps {
  /** Source code string to highlight. */
  code: string;
  /** Language grammar name for @pierre/diffs (or inferred from `filename`). */
  lang?: SupportedLanguages;
  /** Filename shown in the optional header and used to infer language when `lang` is omitted. */
  filename?: string;
  /** Show the Oscilloscope header bar with the filename. Defaults to false. */
  showHeader?: boolean;
  /** Show line numbers in the gutter. Defaults to true. */
  showLineNumbers?: boolean;
  /** Show a copy-to-clipboard button. Defaults to false. */
  showCopyButton?: boolean;
  /** Accessible label for the copy button. Defaults to "Copy code" or "Copy <filename>". */
  copyLabel?: string;
  /** Horizontal overflow behavior. Defaults to "scroll". */
  overflow?: "scroll" | "wrap";
  /** Light and dark theme names passed to @pierre/diffs. */
  theme?: ThemesType;
  /**
   * Color mode behavior. `"auto"` (default) follows Oscilloscope's `data-mode="dark"`
   * attribute and `prefers-color-scheme`. Pass `"light"`, `"dark"`, or `"system"` to override.
   */
  themeType?: CodeThemeMode;
  /** Optional SSR HTML from `preloadCodeBlock()` in `oscilloscope/code/ssr`. */
  prerenderedHTML?: string;
  /** Forwarded to @pierre/diffs `<File />` to bypass WorkerPoolContext when desired. */
  disableWorkerPool?: boolean;
  /** Additional @pierre/diffs FileOptions merged with Oscilloscope defaults. */
  options?: FileOptions<undefined, undefined>;
  id?: string;
  className?: string;
  style?: CSSProperties;
}

function detectOscilloscopeMode(element: HTMLElement | null): ThemeTypes {
  if (typeof window === "undefined") return "system";
  const scoped = element?.closest<HTMLElement>("[data-mode]");
  const modeAttr =
    scoped?.getAttribute("data-mode") ?? document.documentElement.getAttribute("data-mode");
  if (modeAttr === "dark") return "dark";
  if (modeAttr === "light") return "light";
  const target = element ?? document.documentElement;
  const scheme = getComputedStyle(target).colorScheme;
  if (scheme === "dark") return "dark";
  if (scheme === "light") return "light";
  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return "dark";
  }
  return "light";
}

/**
 * Syntax-highlighted code block powered by `@pierre/diffs`, styled with Oscilloscope's
 * Fira Mono typography, recessed surfaces, light/dark mode sync, and optional copy button.
 */
export function CodeBlock({
  code,
  lang,
  filename,
  showHeader = false,
  showLineNumbers = true,
  showCopyButton = false,
  copyLabel,
  overflow = "scroll",
  theme = OSCILLOSCOPE_CODE_THEME,
  themeType = "auto",
  prerenderedHTML,
  disableWorkerPool,
  options,
  id,
  className,
  style,
}: CodeBlockProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const copyResetTimer = useRef<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [resolvedAutoMode, setResolvedAutoMode] = useState<ThemeTypes>(() =>
    themeType === "auto" ? detectOscilloscopeMode(null) : themeType,
  );

  useEffect(() => {
    if (themeType !== "auto") return;
    const host = hostRef.current;
    const sync = () => setResolvedAutoMode(detectOscilloscopeMode(host));
    sync();

    const mo = typeof MutationObserver === "function" ? new MutationObserver(() => sync()) : null;
    if (mo) {
      let node: HTMLElement | null = host ?? document.documentElement;
      while (node) {
        mo.observe(node, {
          attributes: true,
          attributeFilter: ["data-mode", "data-theme", "class", "style"],
        });
        node = node.parentElement;
      }
    }

    const mq =
      typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    mq?.addEventListener("change", sync);

    return () => {
      mo?.disconnect();
      mq?.removeEventListener("change", sync);
    };
  }, [themeType]);

  useEffect(() => {
    return () => {
      if (copyResetTimer.current !== null) {
        window.clearTimeout(copyResetTimer.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (copyResetTimer.current !== null) {
        window.clearTimeout(copyResetTimer.current);
      }
      copyResetTimer.current = window.setTimeout(() => {
        setCopied(false);
        copyResetTimer.current = null;
      }, 2000);
    } catch {
      // Ignore clipboard permission failures so the UI never throws.
    }
  }, [code]);

  const resolvedName = inferCodeFilename(filename, lang);
  const file = useMemo<FileContents>(
    () => ({
      name: resolvedName,
      contents: code,
      ...(lang ? { lang } : null),
    }),
    [resolvedName, code, lang],
  );

  const effectiveThemeType: ThemeTypes = themeType === "auto" ? resolvedAutoMode : themeType;
  const pierreOptions = useMemo(
    () =>
      createCodeOptions({
        showLineNumbers,
        overflow,
        theme,
        themeType: effectiveThemeType,
        options,
      }),
    [showLineNumbers, overflow, theme, effectiveThemeType, options],
  );

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let shadowObserver: MutationObserver | null = null;
    let observedRoot: ShadowRoot | null = null;

    const syncScrollableFocus = () => {
      const container = host.querySelector("diffs-container");
      const root = container?.shadowRoot ?? null;
      if (root && root !== observedRoot && typeof MutationObserver === "function") {
        shadowObserver?.disconnect();
        observedRoot = root;
        shadowObserver = new MutationObserver(syncScrollableFocus);
        shadowObserver.observe(root, { childList: true, subtree: true });
      }
      const codeEl = root?.querySelector<HTMLElement>("[data-code]");
      if (!codeEl) return;
      if (overflow === "scroll") {
        if (codeEl.getAttribute("tabindex") !== "0") codeEl.setAttribute("tabindex", "0");
      } else if (codeEl.hasAttribute("tabindex")) {
        codeEl.removeAttribute("tabindex");
      }
    };

    syncScrollableFocus();
    const hostObserver =
      typeof MutationObserver === "function" ? new MutationObserver(syncScrollableFocus) : null;
    hostObserver?.observe(host, { childList: true, subtree: true });

    return () => {
      hostObserver?.disconnect();
      shadowObserver?.disconnect();
    };
  }, [overflow, code, lang, filename, showLineNumbers, effectiveThemeType]);

  const baseCopyLabel = copyLabel ?? (filename ? `Copy ${filename}` : "Copy code");
  const copiedLabel = filename ? `${filename} copied` : "Code copied";
  const accessibleCopyLabel = copied ? copiedLabel : baseCopyLabel;

  const copyButton = showCopyButton ? (
    <Button
      type="button"
      size="sm"
      shape="square"
      variant="secondary"
      className={showHeader ? "osc-code-copy" : "osc-code-copy osc-code-copy-floating"}
      aria-label={accessibleCopyLabel}
      title={accessibleCopyLabel}
      onClick={handleCopy}
    >
      {copied ? <CheckIcon size={14} aria-hidden /> : <CopyIcon size={14} aria-hidden />}
    </Button>
  ) : null;

  return (
    <div
      ref={hostRef}
      id={id}
      className={className ? "osc-code " + className : "osc-code"}
      style={style}
      data-osc-code-theme={effectiveThemeType}
    >
      {showHeader && (
        <div className="osc-code-header">
          <span className="osc-code-filename">{resolvedName}</span>
          {copyButton}
        </div>
      )}
      <div className="osc-code-body">
        {!showHeader && copyButton}
        <File
          file={file}
          options={pierreOptions}
          prerenderedHTML={prerenderedHTML}
          disableWorkerPool={disableWorkerPool}
        />
      </div>
    </div>
  );
}
