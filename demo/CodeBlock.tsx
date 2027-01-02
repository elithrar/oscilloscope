import { useState } from "react";
import { Button, ButtonGroup } from "@cloudflare/kumo";
import { CodeBlock } from "oscilloscope/code";
import type { SupportedLanguages } from "@pierre/diffs";

interface SampleFile {
  id: "tsx" | "jsonc" | "bash";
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
npm install @cloudflare/kumo @phosphor-icons/react @pierre/diffs github:elithrar/oscilloscope#main`,
  },
];

export default function CodeBlockDemo() {
  const [selected, setSelected] = useState<SampleFile["id"]>("tsx");
  const [lineNumbers, setLineNumbers] = useState(true);
  const [showHeader, setShowHeader] = useState(true);
  const current = SAMPLES.find((item) => item.id === selected) ?? SAMPLES[0]!;

  return (
    <div className="stack">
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
          <Button size="sm" aria-pressed={lineNumbers} onClick={() => setLineNumbers((value) => !value)}>
            Line numbers
          </Button>
          <Button size="sm" aria-pressed={showHeader} onClick={() => setShowHeader((value) => !value)}>
            Header
          </Button>
        </ButtonGroup>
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
  );
}
