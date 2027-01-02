import { lazy, Suspense, useState } from "react";
import {
  Button,
  ClipboardText,
  Code,
  CodeBlock,
  Collapsible,
  Flow,
  Grid,
  GridItem,
  InlineCopyText,
  LayerCard,
  Surface,
  Table,
  Text,
} from "@cloudflare/kumo";
import { LoadBoundary } from "./LoadBoundary";
import { reference, rms } from "./signals";

export function Results({ millivolts = false }: { millivolts?: boolean } = {}) {
  const [selected, setSelected] = useState([0, 1]);
  const unit = millivolts ? "mV" : "V";
  const volts = (value: number, digits: number) =>
    millivolts ? (value * 1000).toFixed(0) : value.toFixed(digits);
  return (
    <div className="scroller">
      <Table aria-label="Capture results">
        <Table.Header variant="compact">
          <Table.Row>
            <Table.CheckHead
              aria-label="Select all results"
              checked={selected.length === 4}
              indeterminate={selected.length > 0 && selected.length < 4}
              onCheckedChange={(all) => setSelected(all ? [0, 1, 2, 3] : [])}
            />
            <Table.Head sticky="left">Trace</Table.Head>
            <Table.Head>Waveform</Table.Head>
            <Table.Head>
              <span className="unit">Hz</span>
            </Table.Head>
            <Table.Head>
              Peak <span className="unit">{unit}</span>
            </Table.Head>
            <Table.Head>
              RMS <span className="unit">{unit}</span>
            </Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {reference.slice(0, 4).map((c) => (
            <Table.Row key={c.id} variant={selected.includes(c.id) ? "selected" : "default"}>
              <Table.CheckCell
                aria-label={"Select CH " + (c.id + 1)}
                checked={selected.includes(c.id)}
                onCheckedChange={(yes) =>
                  setSelected(yes ? [...selected, c.id] : selected.filter((id) => id !== c.id))
                }
              />
              <Table.Cell sticky="left">CH {c.id + 1}</Table.Cell>
              <Table.Cell>{c.wave}</Table.Cell>
              <Table.Cell>{c.frequency}</Table.Cell>
              <Table.Cell>{volts(c.amplitude, 2)}</Table.Cell>
              <Table.Cell>{volts(rms(c), 3)}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    </div>
  );
}
export function Card() {
  const [peak, setPeak] = useState(false);
  return (
    <LayerCard>
      <LayerCard.Secondary>CH 1 / 200 Hz</LayerCard.Secondary>
      <LayerCard.Primary>
        <div className="row">
          <Text>{peak ? "Peak 3.20 V" : "RMS 2.263 V"}</Text>
          <Button size="sm" onClick={() => setPeak(!peak)}>
            {peak ? "Show RMS" : "Show peak"}
          </Button>
        </div>
      </LayerCard.Primary>
    </LayerCard>
  );
}
export function Layout() {
  return (
    <Grid variant="2up" gap="base">
      <GridItem>
        <Surface className="datum">
          <Text variant="secondary">Period</Text>
          <Text>5.00 ms</Text>
        </Surface>
      </GridItem>
      <GridItem>
        <Surface className="datum" color="secondary">
          <Text variant="secondary">Frequency</Text>
          <Text>200 Hz</Text>
        </Surface>
      </GridItem>
    </Grid>
  );
}
export function Disclosure() {
  return (
    <Collapsible.Root>
      <Collapsible.DefaultTrigger>Capture details</Collapsible.DefaultTrigger>
      <Collapsible.DefaultPanel>3000 samples over 10 ms</Collapsible.DefaultPanel>
    </Collapsible.Root>
  );
}
export function Diagram() {
  return (
    <Flow className="pipeline" padding={{ x: 4, y: 22 }} orientation="horizontal" align="center">
      <Flow.Node>Probe</Flow.Node>
      <Flow.Node>ADC</Flow.Node>
      <Flow.Parallel>
        <Flow.List>
          <Flow.Node>Display</Flow.Node>
        </Flow.List>
        <Flow.List>
          <Flow.Node>Buffer</Flow.Node>
        </Flow.List>
      </Flow.Parallel>
    </Flow>
  );
}
export function Copy() {
  const channel = "CH-01-200";
  return (
    <div className="stack">
      <ClipboardText text="capture-2026-12-16.csv" />
      <InlineCopyText
        labels={{ copyAction: channel + ", copy to clipboard", copied: channel + " copied" }}
      >
        {channel}
      </InlineCopyText>
    </div>
  );
}
export function Source() {
  return (
    <div className="stack">
      <Code code="npm install github:elithrar/oscilloscope#main" lang="bash" />
      <CodeBlock
        lang="css"
        code={".readout {\n  color: var(--osc-ink);\n  font-family: var(--osc-mono);\n}"}
      />
    </div>
  );
}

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

const Highlight = lazy(() => import("./Highlight"));
const PierreCodeBlock = lazy(() => import("./CodeBlock"));

export function Highlighted() {
  return (
    <LoadBoundary name="syntax highlighting">
      <Suspense fallback={<pre className="pending code-pending">{source}</pre>}>
        <Highlight source={source} />
      </Suspense>
    </LoadBoundary>
  );
}

export function PierreCode() {
  return (
    <LoadBoundary name="Pierre diffs syntax highlighting">
      <Suspense fallback={<pre className="pending code-pending">{source}</pre>}>
        <PierreCodeBlock />
      </Suspense>
    </LoadBoundary>
  );
}
