import { type PointerEvent, memo, useId, useMemo, useState } from "react";
import { Button } from "@cloudflare/kumo/components/button";
import { ButtonGroup } from "@cloudflare/kumo/components/button-group";
import { Checkbox } from "@cloudflare/kumo/components/checkbox";
import { Input } from "@cloudflare/kumo/components/input";
import { Select } from "@cloudflare/kumo/components/select";
import { Table } from "@cloudflare/kumo/components/table";
import { Tabs } from "@cloudflare/kumo/components/tabs";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { traces } from "oscilloscope/charts";
import { blue, palettes } from "./palettes";
import {
  harmonics,
  nearestPeak,
  reference,
  rms,
  shapes,
  voltage,
  type Channel,
  type Wave,
} from "./signals";

const xs = Array.from({ length: 11 }, (_, i) => i);
const ys = Array.from({ length: 9 }, (_, i) => i);
const hzPerDivision = [10, 20, 50, 100, 200];
const msPerDivision = [0.2, 0.5, 1, 2, 5];
const color = (c: Channel) => `var(--osc-screen-ink, ${traces[c.id]})`;

function TraceKey({ channel }: { channel: Channel }) {
  return (
    <svg className="trace-key" data-channel={channel.id} viewBox="0 0 28 14" aria-hidden="true">
      <path d="M0 7h28" stroke={color(channel)} strokeWidth="2" />
      <g fill={color(channel)} stroke="#192a52" strokeWidth="0.7">
        {channel.id % 3 === 0 ? (
          <circle cx="14" cy="7" r="4.2" />
        ) : channel.id % 3 === 1 ? (
          <rect x="10" y="3" width="8" height="8" />
        ) : (
          <path d="M14 1.75 19.25 7 14 12.25 8.75 7Z" />
        )}
      </g>
    </svg>
  );
}

// Editing one channel preserves the other channel objects and their 3,001-point paths.
const Trace = memo(function Trace({ channel, span }: { channel: Channel; span: number }) {
  // More than a sample per CSS pixel, including when zoomed out.
  const path = Array.from({ length: 3001 }, (_, i) => {
    const y = 400 - voltage(channel, (i / 3000) * span) * 100;
    return (i ? "L" : "M") + (i / 3).toFixed(2) + " " + y.toFixed(2);
  }).join("");
  return <path data-channel={channel.id} className="trace" d={path} stroke={color(channel)} />;
});

type Spike = { hz: number; peak: number; c: Channel };
const PlotLines = memo(function PlotLines({
  channels,
  span,
  spectrum,
  spikes,
  scale,
}: {
  channels: Channel[];
  span: number;
  spectrum: boolean;
  spikes: Spike[];
  scale: number;
}) {
  const id = useId();
  return (
    <svg aria-hidden="true" className="lines" viewBox="0 0 1000 800" preserveAspectRatio="none">
      <defs>
        <pattern id={id} width="100" height="100" patternUnits="userSpaceOnUse">
          <path
            d="M20 0v100M40 0v100M60 0v100M80 0v100M0 20h100M0 40h100M0 60h100M0 80h100"
            className="minor"
          />
        </pattern>
      </defs>
      <rect width="1000" height="800" fill={"url(#" + id + ")"} />
      <g className="major">
        {xs.map((i) => (
          <path key={i} d={"M" + i * 100 + " 0v800"} />
        ))}
        {ys.map((i) => (
          <path key={i} d={"M0 " + i * 100 + "h1000"} />
        ))}
      </g>
      <path d={spectrum ? "M0 800h1000" : "M0 400h1000"} className="zero" />
      <path
        className="ticks"
        d={Array.from(
          { length: 51 },
          (_, i) => "M" + i * 20 + " " + (spectrum ? 785 : 391) + "v" + (spectrum ? 15 : 18),
        ).join("")}
      />
      {spectrum
        ? spikes.map(({ c, hz, peak }) => (
            <path
              key={c.id + "-" + hz}
              className="spikes"
              data-channel={c.id}
              stroke={color(c)}
              d={"M" + (1000 * hz) / span + " 800v-" + (peak * 800) / scale}
            />
          ))
        : channels.map((c) => <Trace key={c.id} channel={c} span={span} />)}
    </svg>
  );
});

function Plot({
  palette,
  channels,
  spectrum,
  setSpectrum,
  division,
}: {
  channels: Channel[];
  spectrum: boolean;
  setSpectrum: (value: boolean) => void;
  division: number;
  palette: typeof blue;
}) {
  const [cursor, setCursor] = useState<number | null>(null);
  const span = division * 10;
  const position = (cursor ?? 0.5) * span;
  // Draw tall peaks first so shorter co-located harmonics are still visible.
  const spikes = useMemo(
    () =>
      spectrum
        ? channels
            .flatMap((c) => harmonics(c, span).map((s) => ({ ...s, c })))
            .sort((a, b) => b.peak - a.peak)
        : [],
    [channels, span, spectrum],
  );
  const scale = spectrum && (spikes[0]?.peak ?? 0) <= 4 ? 4 : 8;
  const picked = nearestPeak(spikes, position, span / 400);
  const readout = channels.map((c) => {
    if (!spectrum) return { c, value: voltage(c, picked) };
    const peak = spikes.find((s) => s.c === c && s.hz === picked)?.peak;
    return { c, value: peak ?? 0 };
  });
  const units = spectrum ? "Hz" : "ms";
  const coordinate = (v: number) => v.toFixed(spectrum ? 0 : 2) + " " + units;
  const cursorText =
    coordinate(picked) +
    " " +
    readout.map(({ c, value }) => "CH " + (c.id + 1) + " " + value.toFixed(2) + " V").join(", ");
  function point(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setCursor(Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)));
  }
  return (
    <div
      className="osc-display scope"
      style={palette.style}
      data-monochrome={palette !== blue || undefined}
    >
      <div className="scope-header">
        <span>
          Voltage <span className="unit">/ V</span>
        </span>
        <Tabs
          aria-label="Plot"
          size="sm"
          value={spectrum ? "spectrum" : "time"}
          tabs={[
            { value: "time", label: "Time" },
            { value: "spectrum", label: "Spectrum" },
          ]}
          onValueChange={(value) => {
            setCursor(null);
            setSpectrum(value === "spectrum");
          }}
        />
        <span>
          {division + " " + units}
          <span className="unit"> / div</span>
        </span>
      </div>
      <div className="screen">
        <div className="y-axis">
          {ys.map((i) => (
            <span key={i}>{spectrum ? (scale * (8 - i)) / 8 : 4 - i}</span>
          ))}
        </div>
        <div
          className="plot"
          onPointerMove={point}
          // iOS Safari can send a mouse press after touchend and blur the range.
          onMouseDownCapture={(event) => event.preventDefault()}
          onPointerDown={(event) => {
            event.currentTarget.querySelector("input")?.focus({ preventScroll: true });
            point(event);
          }}
          onPointerCancel={() => setCursor(null)}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") setCursor(null);
          }}
        >
          <PlotLines channels={channels} spectrum={spectrum} span={span} spikes={spikes} scale={scale} />
          <input
            type="range"
            min="0"
            max="1000"
            value={Math.round((cursor ?? 0.5) * 1000)}
            aria-label="Plot cursor"
            aria-valuetext={cursorText}
            onFocus={() => setCursor((value) => value ?? 0.5)}
            onBlur={() => setCursor(null)}
            onChange={(event) => setCursor(event.currentTarget.valueAsNumber / 1000)}
          />
          {cursor !== null && (
            <div className="cursor" style={{ left: (picked / span) * 100 + "%" }}>
              <div className={picked / span > 0.5 ? "point before" : "point"}>
                <span>{coordinate(picked)}</span>
                {readout.map(({ c, value }) => (
                  <span key={c.id} style={{ color: color(c) }}>
                    CH {c.id + 1} <b>{value.toFixed(2)} V</b>
                  </span>
                ))}
              </div>
              {readout.map(({ c, value }) => (
                <i
                  key={c.id}
                  style={{
                    background: color(c),
                    top: (spectrum ? 100 : 50) - (value * 100) / scale + "%",
                  }}
                />
              ))}
            </div>
          )}
          {channels.length === 0 && <span className="no-signal">All channels off</span>}
        </div>
        <div className="x-axis">
          {xs.map((i) => (
            <span key={i}>{Number(((span * i) / 10).toFixed(2))}</span>
          ))}
        </div>
      </div>
      <div className="plot-footer">
        <div className="legend">
          {channels.map((c) => (
            <span key={c.id}>
              <TraceKey channel={c} />
              CH {c.id + 1}
            </span>
          ))}
        </div>
        <span>{spectrum ? "FREQUENCY / Hz" : "TIME / ms"}</span>
      </div>
    </div>
  );
}

function Reading({
  label,
  value,
  min,
  max,
  step,
  update,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  update: (v: number) => void;
}) {
  const [draft, setDraft] = useState<{ text: string; valid: boolean; original: number } | null>(null);
  return (
    <Input
      size="sm"
      aria-label={label}
      type="number"
      inputMode={step < 1 ? "decimal" : "numeric"}
      min={min}
      max={max}
      step={step}
      value={draft?.text ?? value}
      aria-invalid={!!draft && !draft.valid}
      onChange={(event) => {
        const el = event.currentTarget;
        const valid = el.validity.valid && Number.isFinite(el.valueAsNumber);
        setDraft({ text: el.value, valid, original: draft?.original ?? value });
        if (valid) update(el.valueAsNumber);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && draft) update(draft.original);
        if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
      }}
      onBlur={() => setDraft(null)}
    />
  );
}

export function Instrument() {
  const [channels, setChannels] = useState(reference);
  const [palette, setPalette] = useState(blue);
  const [spectrum, setSpectrum] = useState(false);
  const [timebase, setTimebase] = useState(1);
  const [frequencyStep, setFrequencyStep] = useState(200);
  const [division, setDivision, choices, unit] = spectrum
    ? ([frequencyStep, setFrequencyStep, hzPerDivision, "Hz"] as const)
    : ([timebase, setTimebase, msPerDivision, "ms"] as const);
  const scaleName = spectrum ? "Frequency scale" : "Timebase";
  const active = useMemo(() => channels.filter((c) => c.enabled), [channels]);
  const patch = (id: number, changes: Partial<Channel>) =>
    setChannels((rows) => rows.map((c) => (c.id === id ? { ...c, ...changes } : c)));
  return (
    <>
      <Plot
        palette={palette}
        channels={active}
        spectrum={spectrum}
        setSpectrum={setSpectrum}
        division={division}
      />
      <div className="bench">
        <h2>Channels</h2>
        <div className="timebase-keys">
          <ButtonGroup aria-label={scaleName}>
            {choices.map((value) => (
              <Button
                size="sm"
                key={value}
                aria-pressed={division === value}
                onClick={() => setDivision(value)}
              >
                {value} {unit}
              </Button>
            ))}
          </ButtonGroup>
        </div>
        <div className="rule" />
        <ButtonGroup aria-label="Display colors" className="display-keys">
          {palettes.map((choice) => (
            <Button
              key={choice.name}
              size="sm"
              aria-pressed={palette === choice}
              aria-label={choice.name}
              title={choice.name}
              onClick={() => setPalette(choice)}
            >
              <svg viewBox="0 0 30 16" width="30" height="16" aria-hidden="true" style={choice.style}>
                <path
                  d="M2 8C5 8 5 3 8.5 3S11.5 8 15 8 18 13 21.5 13 25 8 28 8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
              </svg>
            </Button>
          ))}
        </ButtonGroup>
        <div className="visibility-keys">
          <ButtonGroup aria-label="Visible channels">
            {[true, false].map((enabled) => (
              <Button
                size="sm"
                key={String(enabled)}
                aria-pressed={channels.every((c) => c.enabled === enabled)}
                onClick={() => setChannels(channels.map((c) => ({ ...c, enabled })))}
              >
                {enabled ? "All" : "None"}
              </Button>
            ))}
          </ButtonGroup>
        </div>
        <div className="timebase-picker">
          <Select<number>
            aria-label={scaleName}
            size="sm"
            className="timebase"
            items={choices.map((value) => ({ value, label: value + " " + unit + "/div" }))}
            value={division}
            onValueChange={(v) => {
              if (v !== null) setDivision(v);
            }}
          />
        </div>
        <Button
          size="sm"
          icon={<ArrowCounterClockwiseIcon size={14} />}
          onClick={() => {
            setChannels(reference);
            setPalette(blue);
            setTimebase(1);
            setFrequencyStep(200);
            setSpectrum(false);
          }}
        >
          Reset
        </Button>
      </div>
      <Table aria-label="Signal channels" className="channels">
        <Table.Header>
          <Table.Row>
            <Table.Head>Trace</Table.Head>
            <Table.Head>Waveform</Table.Head>
            <Table.Head>
              Frequency <small>Hz</small>
            </Table.Head>
            <Table.Head>
              Amplitude <small>V</small>
            </Table.Head>
            <Table.Head>
              Phase <small>°</small>
            </Table.Head>
            <Table.Head>
              Period <small>ms</small>
            </Table.Head>
            <Table.Head>
              Peak–peak <small>V</small>
            </Table.Head>
            <Table.Head>
              RMS <small>V</small>
            </Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {channels.map((c) => {
            const id = c.id;
            const label = "CH " + (id + 1);
            return (
              <Table.Row key={id} data-off={!c.enabled || undefined}>
                <Table.Cell>
                  <div className="channel-name">
                    <Checkbox
                      checked={c.enabled}
                      aria-label={"Show " + label}
                      onCheckedChange={(v) => patch(id, { enabled: v })}
                    />
                    <span
                      className="swatch"
                      style={palette.style}
                      data-monochrome={palette !== blue || undefined}
                    >
                      <TraceKey channel={c} />
                    </span>
                    {label}
                  </div>
                </Table.Cell>
                <Table.Cell>
                  <Select<Wave>
                    aria-label={label + " waveform"}
                    size="sm"
                    className="waveform"
                    value={c.wave}
                    items={shapes.map((value) => ({ value, label: value }))}
                    onValueChange={(v) => {
                      if (v) patch(id, { wave: v });
                    }}
                  />
                </Table.Cell>
                <Table.Cell data-unit="Hz">
                  <Reading
                    label={label + " frequency (Hz)"}
                    value={c.frequency}
                    min={10}
                    max={2000}
                    step={1}
                    update={(v) => patch(id, { frequency: v })}
                  />
                </Table.Cell>
                <Table.Cell data-unit="V">
                  <Reading
                    label={label + " amplitude (V)"}
                    value={c.amplitude}
                    min={0}
                    max={4}
                    step={0.1}
                    update={(v) => patch(id, { amplitude: v })}
                  />
                </Table.Cell>
                <Table.Cell data-unit="°">
                  <Reading
                    label={label + " phase (degrees)"}
                    value={c.phase}
                    min={-360}
                    max={360}
                    step={1}
                    update={(v) => patch(id, { phase: v })}
                  />
                </Table.Cell>
                <Table.Cell>{(1000 / c.frequency).toFixed(2)}</Table.Cell>
                <Table.Cell>{(2 * c.amplitude).toFixed(2)}</Table.Cell>
                <Table.Cell>
                  <span aria-hidden="true" className="voltage-scale">
                    <span style={{ width: (rms(c) / 4) * 100 + "%" }} />
                  </span>
                  {rms(c).toFixed(3)}
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table.Body>
      </Table>
    </>
  );
}
