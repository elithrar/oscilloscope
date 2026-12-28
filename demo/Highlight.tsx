import { CodeHighlighted, ShikiProvider } from "@cloudflare/kumo/code";

export default function Highlight({ source }: { source: string }) {
  return (
    <ShikiProvider engine="javascript" languages={["tsx"]}>
      <CodeHighlighted className="source" lang="tsx" code={source} showLineNumbers showCopyButton />
    </ShikiProvider>
  );
}
