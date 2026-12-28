import { CodeHighlighted, ShikiProvider } from "@cloudflare/kumo/code";

const source = `import {
  Button,
  ButtonGroup,
} from "@cloudflare/kumo";
import "oscilloscope/styles.css";

export const Trigger = () => (
  <ButtonGroup aria-label="Run">
    <Button>Arm</Button>
    <Button>Stop</Button>
  </ButtonGroup>
);`;

export default function Highlight() {
  return (
    <ShikiProvider engine="javascript" languages={["tsx"]}>
      <CodeHighlighted className="source" lang="tsx" code={source} showLineNumbers showCopyButton />
    </ShikiProvider>
  );
}
