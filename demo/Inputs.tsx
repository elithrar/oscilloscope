import { useState } from "react";
import {
  Autocomplete,
  Button,
  Combobox,
  DatePicker,
  type DateRange,
  Field,
  InlineCopyText,
  Input,
  InputArea,
  InputGroup,
  Label,
  Select,
  SensitiveInput,
  Switch,
  TagInput,
  Textarea,
} from "@cloudflare/kumo";
import { WaveSineIcon } from "@phosphor-icons/react";

const probes = ["Passive 1×", "Passive 10×", "Passive 100×", "Differential", "Current clamp", "Optical"];
const measurements = [
  "Amplitude",
  "Frequency",
  "Period",
  "Phase",
  "Peak to peak",
  "RMS voltage",
  "Rise time",
  "Fall time",
];

export function Entry() {
  const [gain, setGain] = useState("16");
  return (
    <div className="stack">
      <Input label="Capture name" placeholder="Untitled" defaultValue="Bench run 04" />
      <Input
        type="number"
        label="Attenuation"
        value={gain}
        onChange={(e) => setGain(e.currentTarget.value)}
        error={!["1", "10", "100"].includes(gain) ? "Choose 1, 10 or 100." : undefined}
      />
    </div>
  );
}

export function Group() {
  return (
    <div className="stack">
      <InputGroup label="Carrier">
        <InputGroup.Addon>
          <WaveSineIcon size={16} />
        </InputGroup.Addon>
        <InputGroup.Input aria-label="Carrier" defaultValue="2.5" type="number" step="0.5" />
        <InputGroup.Addon align="end">kHz</InputGroup.Addon>
      </InputGroup>
      <InputGroup label="Filename" size="sm">
        <InputGroup.Input aria-label="Filename" defaultValue="trace-04" />
        <InputGroup.Suffix>.csv</InputGroup.Suffix>
      </InputGroup>
    </div>
  );
}

export function Fields() {
  return (
    <div className="stack">
      <div className="stack compact">
        <Label htmlFor="probe" tooltip="Printed on the probe housing" showOptional>
          Probe ID
        </Label>
        <Input id="probe" aria-label="Probe ID" placeholder="P-240" />
      </div>
      <Field label="Auto zero" controlFirst description="Subtract the mean voltage.">
        <Switch name="autoZero" aria-label="Auto zero" />
      </Field>
    </div>
  );
}

export function Tags() {
  const [tags, setTags] = useState(["2 kHz", "AC"]);
  return <TagInput label="Tags" value={tags} onValueChange={setTags} placeholder="Add tag" />;
}
export function Notes() {
  return (
    <div className="stack">
      <InputArea
        label="Notes"
        minRows={2}
        maxRows={6}
        autoResize
        defaultValue="Noise floor below 12 mV."
      />
      <Textarea label="Probe settings" rows={2} defaultValue="10× attenuation" />
    </div>
  );
}
export function Secret() {
  const [code, setCode] = useState("SAMPLE-042");
  return (
    <div className="device-code">
      <SensitiveInput label="Device code" value={code} onValueChange={setCode} />
      <InlineCopyText value={code} disabled={!code}>
        Copy
      </InlineCopyText>
    </div>
  );
}

export function Selectors() {
  return (
    <div className="stack">
      <Select
        className="fluid"
        label="Bandwidth"
        items={{
          full: "Full",
          low: "20 MHz",
          high: "200 MHz",
          custom: { label: "Custom", disabled: true },
        }}
        defaultValue="full"
      />
      <Select
        className="fluid"
        label="Channel"
        size="sm"
        items={{ A: "A", B: "B", C: "C" }}
        multiple
        defaultValue={["A", "B"]}
      />
    </div>
  );
}
export function ProbeList() {
  return (
    <div className="stack">
      <Combobox items={probes} label="Probe">
        <Combobox.TriggerInput placeholder="Select a probe" />
        <Combobox.Content>
          <Combobox.Empty>No probe found</Combobox.Empty>
          <Combobox.List>
            {(item: string) => (
              <Combobox.Item key={item} value={item}>
                {item}
              </Combobox.Item>
            )}
          </Combobox.List>
        </Combobox.Content>
      </Combobox>
      <Combobox multiple items={measurements} defaultValue={["Phase", "Period"]} label="Readouts">
        <Combobox.TriggerMultipleWithInput
          placeholder="Add readout"
          renderItem={(item: string) => (
            <Combobox.Chip key={item} removeLabel={"Remove " + item}>
              {item}
            </Combobox.Chip>
          )}
        />
        <Combobox.Content>
          <Combobox.Empty>No matching readout</Combobox.Empty>
          <Combobox.List>
            {(item: string) => (
              <Combobox.Item key={item} value={item}>
                {item}
              </Combobox.Item>
            )}
          </Combobox.List>
        </Combobox.Content>
      </Combobox>
    </div>
  );
}
export function Completion() {
  return (
    <Autocomplete items={measurements} label="Measurement">
      <Autocomplete.InputGroup placeholder="Find a measurement" />
      <Autocomplete.Content>
        <Autocomplete.List>
          {(item: string) => (
            <Autocomplete.Item key={item} value={item}>
              {item}
            </Autocomplete.Item>
          )}
        </Autocomplete.List>
      </Autocomplete.Content>
    </Autocomplete>
  );
}
export function Calendar() {
  const [date, setDate] = useState<Date | undefined>(new Date(2026, 11, 16));
  return (
    <DatePicker mode="single" selected={date} onChange={setDate} defaultMonth={new Date(2026, 11, 1)} />
  );
}
export function DateWindow() {
  // Keep the DateRangePicker link. Its deprecated calendar skips shorter months.
  const [range, setRange] = useState<DateRange>();
  return (
    <div className="date-window stack">
      <DatePicker mode="range" numberOfMonths={2} fixedWeeks selected={range} onChange={setRange} />
      <div className="row">
        <Button size="sm" disabled={!range} onClick={() => setRange(undefined)}>
          Reset dates
        </Button>
        {range && (
          <output>
            {range.from?.toLocaleDateString() ?? "…"} – {range.to?.toLocaleDateString() ?? "…"}
          </output>
        )}
      </div>
      <small>Uses DatePicker in range mode, Kumo’s replacement for DateRangePicker.</small>
    </div>
  );
}
