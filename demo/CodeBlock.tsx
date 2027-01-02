import { useState } from "react";
import { Button, ButtonGroup, Table } from "@cloudflare/kumo";
import { CodeBlock } from "oscilloscope/code";
import type { SupportedLanguages } from "@pierre/diffs";

interface SampleFile {
  id: "tsx" | "jsonc" | "bash";
  label: string;
  filename: string;
  lang: SupportedLanguages;
  code: string;
}

interface UsageExample {
  id: "react" | "ssr" | "pierre";
  label: string;
  filename: string;
  lang: SupportedLanguages;
  code: string;
}

const SAMPLES: readonly SampleFile[] = [
  {
    id: "tsx",
    label: "TSX",
    filename: "Trigger.tsx",
    lang: "tsx",
    code: `import { CodeBlock } from "oscilloscope/code";
import "oscilloscope/styles.css";

export function CaptureSnippet({ source }: { source: string }) {
  return (
    <CodeBlock
      filename="capture.ts"
      lang="ts"
      code={source}
      showHeader
      showCopyButton
    />
  );
}`,
  },
  {
    id: "jsonc",
    label: "JSONC",
    filename: "capture.jsonc",
    lang: "jsonc",
    code: `{
  // Trigger channel and sample window
  "channel": "CH1",
  "sample_rate_hz": 250000,
  "coupling": "dc",
  "trigger": { "edge": "rising", "level_v": 1.25 }
}`,
  },
  {
    id: "bash",
    label: "Shell",
    filename: "capture.sh",
    lang: "bash",
    code: `# Install Oscilloscope with optional @pierre/diffs support
npm install @cloudflare/kumo @phosphor-icons/react @pierre/diffs github:elithrar/oscilloscope#v0.4.0`,
  },
];

const USAGE_EXAMPLES: readonly UsageExample[] = [
  {
    id: "react",
    label: "React",
    filename: "Example.tsx",
    lang: "tsx",
    code: `// npm install @pierre/diffs github:elithrar/oscilloscope#v0.4.0
import { CodeBlock } from "oscilloscope/code";
import "oscilloscope/styles.css";

export function Example({ source }: { source: string }) {
  return (
    <CodeBlock
      filename="weir.jsonc"
      lang="jsonc"
      code={source}
      showHeader
      showCopyButton
    />
  );
}`,
  },
  {
    id: "ssr",
    label: "Astro / SSR",
    filename: "CodeBlock.astro",
    lang: "ts",
    code: `// Zero-JS Declarative Shadow DOM via @pierre/diffs/ssr
import "oscilloscope/theme.css";
import { renderCodeBlockHTML } from "oscilloscope/code/ssr";

export async function renderSnippet(code: string) {
  return renderCodeBlockHTML({
    filename: "weir.jsonc",
    lang: "jsonc",
    code,
    showLineNumbers: true,
  });
}`,
  },
  {
    id: "pierre",
    label: "Pierre FileDiff",
    filename: "DiffView.tsx",
    lang: "tsx",
    code: `// Apply Oscilloscope's theme tokens to any @pierre/diffs component
import { FileDiff } from "@pierre/diffs/react";
import { createCodeOptions } from "oscilloscope/code";

const options = createCodeOptions({ showLineNumbers: true, overflow: "scroll" });

export function DiffView({ fileDiff }: { fileDiff: Parameters<typeof FileDiff>[0]["fileDiff"] }) {
  return (
    <div className="osc-code">
      <div className="osc-code-body">
        <FileDiff fileDiff={fileDiff} options={options} />
      </div>
    </div>
  );
}`,
  },
];

const PROP_ROWS: ReadonlyArray<readonly [prop: string, type: string, def: string, notes: string]> = [
  ["code", "string", "—", "Source code string highlighted by @pierre/diffs."],
  ["lang", "SupportedLanguages", "inferred", "Language grammar name (or inferred from filename)."],
  ["filename", "string", "snippet.<lang>", "Shown in the optional header and used to infer language."],
  ["showHeader", "boolean", "false", "Renders the Oscilloscope header bar above the code block."],
  ["showLineNumbers", "boolean", "true", "Displays line numbers in the Pierre gutter."],
  ["showCopyButton", "boolean", "false", "Adds a copy-to-clipboard button in the header or top corner."],
  ["copyLabel", "string", "Copy code", "Accessible label for the copy button (uses filename when set)."],
  [
    "overflow",
    '"scroll" | "wrap"',
    '"scroll"',
    "Horizontal scrolling (keyboard-focusable) or line wrapping.",
  ],
  [
    "theme",
    "ThemesType",
    "OSCILLOSCOPE_CODE_THEME",
    "Light/dark Pierre or Shiki theme names (WCAG AA defaults).",
  ],
  [
    "themeType",
    '"auto" | ThemeTypes',
    '"auto"',
    '"auto" syncs with data-mode="dark" and prefers-color-scheme.',
  ],
  [
    "prerenderedHTML",
    "string",
    "—",
    "Optional SSR HTML from preloadCodeBlock() for zero-flash hydration.",
  ],
  ["disableWorkerPool", "boolean", "false", "Forwarded to @pierre/diffs/react <File />."],
  ["options", "FileOptions", "—", "Extra @pierre/diffs options merged with Oscilloscope defaults."],
];

const TOKEN_ROWS: ReadonlyArray<readonly [token: string, def: string, notes: string]> = [
  ["--osc-code-bg", "var(--osc-paper)", "Surface background for the outer .osc-code frame."],
  ["--osc-code-font-size", "var(--osc-label)", "Monospace font size inside @pierre/diffs Shadow DOM."],
  ["--osc-code-line-height", "1.55", "Line height applied to code lines and line numbers."],
];

export default function CodeBlockDemo() {
  const [selected, setSelected] = useState<SampleFile["id"]>("tsx");
  const [usage, setUsage] = useState<UsageExample["id"]>("react");
  const [lineNumbers, setLineNumbers] = useState(true);
  const [showHeader, setShowHeader] = useState(true);
  const current = SAMPLES.find((item) => item.id === selected) ?? SAMPLES[0]!;
  const currentUsage = USAGE_EXAMPLES.find((item) => item.id === usage) ?? USAGE_EXAMPLES[0]!;

  return (
    <div className="waveform-demo stack">
      <div className="waveform-section">
        <div className="waveform-head">
          <h3>Interactive preview (@pierre/diffs)</h3>
          <div className="row">
            <ButtonGroup aria-label="Sample language">
              {SAMPLES.map((item) => (
                <Button
                  key={item.id}
                  size="sm"
                  aria-pressed={selected === item.id}
                  onClick={() => setSelected(item.id)}
                >
                  {item.label}
                </Button>
              ))}
            </ButtonGroup>
            <ButtonGroup aria-label="Code display options">
              <Button
                size="sm"
                aria-pressed={lineNumbers}
                onClick={() => setLineNumbers((value) => !value)}
              >
                Line numbers
              </Button>
              <Button
                size="sm"
                aria-pressed={showHeader}
                onClick={() => setShowHeader((value) => !value)}
              >
                Header
              </Button>
            </ButtonGroup>
          </div>
        </div>
        <CodeBlock
          filename={current.filename}
          lang={current.lang}
          code={current.code}
          showHeader={showHeader}
          showLineNumbers={lineNumbers}
          showCopyButton
        />
      </div>

      <div className="waveform-section">
        <div className="waveform-head">
          <h3>Usage with @pierre/diffs</h3>
          <ButtonGroup aria-label="Pierre diffs usage mode">
            {USAGE_EXAMPLES.map((item) => (
              <Button
                key={item.id}
                size="sm"
                aria-pressed={usage === item.id}
                onClick={() => setUsage(item.id)}
              >
                {item.label}
              </Button>
            ))}
          </ButtonGroup>
        </div>
        <CodeBlock
          filename={currentUsage.filename}
          lang={currentUsage.lang}
          code={currentUsage.code}
          showHeader
          showCopyButton
        />
      </div>

      <div className="waveform-section">
        <div className="waveform-head">
          <h3>Props</h3>
        </div>
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
        <section className="waveform-props" tabIndex={0} aria-label="CodeBlock props">
          <Table aria-label="CodeBlock props">
            <Table.Header variant="compact">
              <Table.Row>
                <Table.Head>Prop</Table.Head>
                <Table.Head>Type</Table.Head>
                <Table.Head>Default</Table.Head>
                <Table.Head>Description</Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {PROP_ROWS.map(([name, type, def, notes]) => (
                <Table.Row key={name}>
                  <Table.Cell>
                    <code>{name}</code>
                  </Table.Cell>
                  <Table.Cell>
                    <code>{type}</code>
                  </Table.Cell>
                  <Table.Cell>
                    <code>{def}</code>
                  </Table.Cell>
                  <Table.Cell>{notes}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </section>
      </div>

      <div className="waveform-section">
        <div className="waveform-head">
          <h3>CSS custom properties</h3>
        </div>
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
        <section className="waveform-props" tabIndex={0} aria-label="CodeBlock CSS tokens">
          <Table aria-label="CodeBlock CSS tokens">
            <Table.Header variant="compact">
              <Table.Row>
                <Table.Head>Token</Table.Head>
                <Table.Head>Default</Table.Head>
                <Table.Head>Role</Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {TOKEN_ROWS.map(([token, def, notes]) => (
                <Table.Row key={token}>
                  <Table.Cell>
                    <code>{token}</code>
                  </Table.Cell>
                  <Table.Cell>
                    <code>{def}</code>
                  </Table.Cell>
                  <Table.Cell>{notes}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table>
        </section>
      </div>
    </div>
  );
}
