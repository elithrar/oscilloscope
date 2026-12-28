import { useState } from "react";
import {
  Button,
  ButtonGroup,
  Checkbox,
  InputGroup,
  LinkButton,
  Radio,
  RefreshButton,
  Slider,
  Switch,
  Toolbar,
  useKumoToastManager,
} from "@cloudflare/kumo";
import {
  ArrowClockwiseIcon,
  MinusIcon,
  PlusIcon,
  PlayIcon,
  StopIcon,
  PauseIcon,
} from "@phosphor-icons/react";

export function Keys() {
  const [run, setRun] = useState(false);
  const [held, setHeld] = useState(false);
  const [samples, setSamples] = useState(0);
  const toast = useKumoToastManager();
  return (
    <div className="stack">
      <div className="row">
        <Button
          variant="primary"
          icon={run ? <StopIcon size={15} /> : <PlayIcon size={15} />}
          onClick={() => {
            setRun(!run);
            setHeld(false);
            toast.add({
              title: run ? "Acquisition stopped" : "Acquisition started",
              variant: "success",
            });
          }}
        >
          {run ? "Stop" : "Run"}
        </Button>
        <Button aria-pressed={held} onClick={() => setHeld(!held)} icon={<PauseIcon size={15} />}>
          Hold
        </Button>
        <Button variant="outline" onClick={() => setSamples((n) => n + 1)}>
          Sample
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setSamples(0);
            setHeld(false);
          }}
        >
          Reset
        </Button>
        <output>{samples} samples</output>
      </div>
      <div className="row">
        <Button
          variant="destructive"
          size="sm"
          onClick={() => {
            setRun(false);
            setHeld(false);
            setSamples(0);
          }}
        >
          Clear all
        </Button>
        <Button
          variant="secondary-destructive"
          size="sm"
          onClick={() => setSamples((n) => Math.max(0, n - 1))}
        >
          Remove last
        </Button>
        <Button size="sm" disabled>
          Export
        </Button>
        <Button size="sm" loading>
          Reading
        </Button>
      </div>
    </div>
  );
}

export function Sizes() {
  const [chosen, choose] = useState("base");
  return (
    <div className="row">
      {(["xs", "sm", "base", "lg"] as const).map((size) => (
        <Button key={size} size={size} aria-pressed={chosen === size} onClick={() => choose(size)}>
          {size}
        </Button>
      ))}
      <RefreshButton aria-label="Restore base size" onClick={() => choose("base")} />
      <LinkButton href="#instrument">Plot</LinkButton>
    </div>
  );
}

export function Scale() {
  const [gain, setGain] = useState(1);
  return (
    <div className="row">
      <ButtonGroup aria-label="Gain">
        <Button
          aria-label="Decrease gain"
          shape="square"
          disabled={gain === 1 / 8}
          onClick={() => setGain(gain / 2)}
        >
          <MinusIcon />
        </Button>
        <Button onClick={() => setGain(1)}>1×</Button>
        <Button
          aria-label="Increase gain"
          shape="square"
          disabled={gain === 8}
          onClick={() => setGain(gain * 2)}
        >
          <PlusIcon />
        </Button>
      </ButtonGroup>
      <output>Gain {gain}×</output>
    </div>
  );
}

export function Channels() {
  const [visible, setVisible] = useState(["1", "3"]);
  return (
    <div className="stack">
      <div className="row">
        <Checkbox
          label="All"
          indeterminate={visible.length > 0 && visible.length < 3}
          checked={visible.length === 3}
          onCheckedChange={(v) => setVisible(v ? ["1", "2", "3"] : [])}
        />
        <Checkbox.Group
          value={visible}
          onValueChange={setVisible}
          orientation="horizontal"
          aria-label="Channels"
        >
          {["1", "2", "3"].map((id) => (
            <Checkbox.Item key={id} label={"CH " + id} value={id} />
          ))}
        </Checkbox.Group>
      </div>
      <Checkbox.Group defaultValue={["time", "voltage"]}>
        <Checkbox.Legend>Export columns</Checkbox.Legend>
        <Checkbox.Item label="Time" value="time" />
        <Checkbox.Item label="Voltage" value="voltage" />
        <Checkbox.Item label="Phase" value="phase" disabled />
      </Checkbox.Group>
    </div>
  );
}

export function Switches() {
  const [coupled, setCoupled] = useState(true);
  return (
    <div className="stack">
      <div className="row">
        <Switch label="Coupling" checked={coupled} onCheckedChange={setCoupled} />
        <Switch size="sm" variant="neutral" label="Invert" defaultChecked />
        <Switch size="sm" disabled label="Lock" />
      </div>
      <Switch.Group legend="Filters">
        <Switch.Item size="sm" label="Remove DC offset" defaultChecked />
        <Switch.Item size="sm" label="Limit bandwidth" />
        <Switch.Item size="sm" label="Average" disabled />
      </Switch.Group>
    </div>
  );
}

export function Radios() {
  return (
    <div className="stack">
      <Radio.Group legend="Trigger" defaultValue="auto" orientation="horizontal" name="trigger">
        <Radio.Item value="auto" label="Auto" />
        <Radio.Item value="normal" label="Normal" />
        <Radio.Item value="single" label="Single" />
      </Radio.Group>
      <Radio.Group legend="Coupling" appearance="segmented" defaultValue="dc" name="coupling">
        <Radio.Item value="dc" label="DC" />
        <Radio.Item value="ac" label="AC" />
        <Radio.Item value="gnd" label="GND" />
      </Radio.Group>
      <Radio.Group
        legend="Sampling"
        appearance="card"
        orientation="horizontal"
        defaultValue="fast"
        name="sampling"
      >
        <Radio.Item value="fast" label="Fast" description="25 kS/s" />
        <Radio.Item value="slow" label="Slow" description="5 kS/s" />
      </Radio.Group>
    </div>
  );
}

export function Sliders() {
  return (
    <div className="stack">
      <Slider
        label={
          <>
            Gain / <span className="unit">dB</span>
          </>
        }
        min={-12}
        max={12}
        defaultValue={3}
      />
      <Slider
        label={
          <>
            Gate / <span className="unit">ms</span>
          </>
        }
        defaultValue={[25, 75]}
        size="sm"
        getAriaLabel={(i) => (i ? "End of gate" : "Start of gate")}
      />
      <Slider size="sm" label="Trigger holdoff" defaultValue={42} disabled />
    </div>
  );
}

export function Trim() {
  const [offset, setOffset] = useState(0);
  return (
    <Toolbar aria-label="Adjust trigger offset">
      <Toolbar.Button aria-label="Earlier" icon={MinusIcon} onClick={() => setOffset((n) => n - 1)} />
      <Toolbar.InputGroup>
        <InputGroup.Input
          aria-label="Offset"
          type="number"
          value={offset}
          onChange={(e) => {
            if (e.currentTarget.validity.valid && Number.isFinite(e.currentTarget.valueAsNumber))
              setOffset(e.currentTarget.valueAsNumber);
          }}
        />
        <InputGroup.Addon align="end">ms</InputGroup.Addon>
      </Toolbar.InputGroup>
      <Toolbar.Button aria-label="Later" icon={PlusIcon} onClick={() => setOffset((n) => n + 1)} />
      <Toolbar.Button aria-label="Center" icon={ArrowClockwiseIcon} onClick={() => setOffset(0)} />
      <Toolbar.Link href="#instrument">Plot</Toolbar.Link>
    </Toolbar>
  );
}
