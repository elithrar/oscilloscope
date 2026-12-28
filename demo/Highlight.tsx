import { CodeHighlighted, ShikiProvider } from "@cloudflare/kumo/code";

const source = `import { Button } from "@cloudflare/kumo";
import "oscilloscope/styles.css";

export function Trigger() {
  return <Button variant="primary">Arm trigger</Button>;
}`;

export default function Highlight() {
  return (
    <ShikiProvider engine="javascript" languages={["tsx"]}>
      <CodeHighlighted lang="tsx" code={source} showLineNumbers showCopyButton />
    </ShikiProvider>
  );
}
