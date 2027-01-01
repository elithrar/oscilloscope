import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Button, ButtonGroup, Table } from "@cloudflare/kumo";
import { ArrowUpIcon, MicrophoneIcon, StopIcon } from "@phosphor-icons/react";
import { Waveform, type WaveformProps } from "oscilloscope/waveform";
import { phosphor } from "./palettes";

type SignalPreset = "speech" | "steady" | "quiet" | "paused";

interface WaveformStyleChoice {
  id: "transparent" | "phosphor" | "blue";
  name: string;
  solid: boolean;
  swatchStyle: CSSProperties;
  props: Pick<WaveformProps, "backgroundColor" | "color" | "gridColor" | "axisColor">;
}

const WAVEFORM_STYLES: readonly WaveformStyleChoice[] = [
  {
    id: "transparent",
    name: "Blue on transparent",
    solid: false,
    swatchStyle: {
      color: "light-dark(#143dcd, #7da4ff)",
      backgroundColor: "var(--osc-paper)",
    },
    props: {},
  },
  {
    id: "phosphor",
    name: "Green on black",
    solid: true,
    swatchStyle: {
      color: phosphor.foregroundColor,
      backgroundColor: phosphor.backgroundColor,
    },
    props: {
      backgroundColor: phosphor.backgroundColor,
      color: phosphor.foregroundColor,
      gridColor: phosphor.gridColor,
      axisColor: "#348f5a",
    },
  },
  {
    id: "blue",
    name: "White on blue",
    solid: true,
    swatchStyle: {
      color: "#ffffff",
      backgroundColor: "#143dcd",
    },
    props: {
      backgroundColor: "#143dcd",
      color: "#ffffff",
      gridColor: "#ffffff2e",
      axisColor: "#ffffff66",
    },
  },
];

const SCRIPT = [
  "Focus",
  "the",
  "next",
  "wave",
  "on",
  "parser",
  "edge",
  "cases,",
  "keep",
  "workers",
  "in",
  "files-only",
  "unless",
  "tests",
  "fail,",
  "and",
  "merge",
  "once",
  "quorum",
  "hits",
  "80%.",
];

const PROP_ROWS: ReadonlyArray<readonly [prop: string, type: string, def: string, notes: string]> = [
  ["active", "boolean", "true", "Runs the animation loop and input sampling while true."],
  [
    "analyser",
    "AnalyserNode | null",
    "null",
    "Web Audio AnalyserNode sampled directly per animation frame.",
  ],
  ["getLevel", "() => number", "—", "Per-frame 0–1 amplitude callback; avoids React re-renders."],
  ["level", "number", "—", "Static or controlled 0–1 input level when analyser/getLevel are omitted."],
  [
    "divisions",
    "number",
    "10",
    "Horizontal grid intervals (draws divisions − 1 faint vertical lines; 0 hides them).",
  ],
  ["cycles", "number", "5.5", "Sine cycles visible across the component width."],
  ["speed", "number", "1.5", "Rightward travel speed in cycles per second."],
  ["strokeWidth", "number", "1.6", "Sine trace stroke width in CSS pixels."],
  [
    "color",
    "string",
    "--osc-waveform-color",
    "Trace stroke override. Defaults to chart blue (#143dcd light / #7da4ff dark).",
  ],
  [
    "backgroundColor",
    "string",
    "--osc-waveform-bg",
    "Surface background override. Defaults to transparent.",
  ],
  [
    "gridColor",
    "string",
    "--osc-waveform-grid",
    "Faint vertical grid line color override (defaults to 15% of trace color).",
  ],
  [
    "axisColor",
    "string",
    "--osc-waveform-axis",
    "Center horizontal baseline color override (defaults to 31% of trace color).",
  ],
  [
    "height",
    "CSSProperties['height']",
    "3rem",
    "CSS height or pixels; defaults to 3rem via CSS unless overridden.",
  ],
  [
    "label",
    "string",
    "—",
    "Accessible label (sets role='img'). Hidden from assistive technology when omitted.",
  ],
  ["id", "string", "—", "Element ID applied to the .osc-waveform wrapper."],
  ["className", "string", "—", "Appended to the .osc-waveform wrapper element."],
  ["style", "CSSProperties", "—", "Inline style overrides, including CSS custom properties."],
];

const TOKEN_ROWS: ReadonlyArray<readonly [token: string, def: string, notes: string]> = [
  ["--osc-waveform-bg", "transparent", "Surface behind the graticule and trace."],
  ["--osc-waveform-color", "light-dark(#143dcd, #7da4ff)", "Sine trace stroke color."],
  [
    "--osc-waveform-grid",
    "color-mix(in srgb, var(--osc-waveform-color) 15%, transparent)",
    "Faint vertical grid divisions.",
  ],
  [
    "--osc-waveform-axis",
    "color-mix(in srgb, var(--osc-waveform-color) 31%, transparent)",
    "Single center horizontal baseline.",
  ],
];

function simulatedSpeech(seconds: number): number {
  const period = 4.2;
  const u = (((seconds % period) + period) % period) / period;
  if (u > 0.82) return 0.055;
  const phrase = Math.sin((u / 0.82) * Math.PI);
  const syllables =
    0.58 + 0.26 * Math.sin(2 * Math.PI * 6 * u) + 0.16 * Math.cos(2 * Math.PI * 11 * u + 0.8);
  return Math.max(0.055, Math.min(0.95, 0.055 + Math.pow(phrase, 0.65) * syllables * 0.9));
}

export function WaveformExamples() {
  const [signal, setSignal] = useState<SignalPreset>("speech");
  const [palette, setPalette] = useState<WaveformStyleChoice>(WAVEFORM_STYLES[0]!);

  const signalRef = useRef<SignalPreset>(signal);
  const startedRef = useRef<number | null>(null);

  useEffect(() => {
    signalRef.current = signal;
  }, [signal]);

  const getStandaloneLevel = useCallback(() => {
    const now = performance.now();
    startedRef.current ??= now;
    const mode = signalRef.current;
    const elapsed = (now - startedRef.current) / 1000;
    if (mode === "quiet") return 0.06 + 0.015 * Math.sin(elapsed * 2);
    if (mode === "steady") return 0.68 + 0.08 * Math.sin(elapsed * 3);
    if (mode === "paused") return 0.05;
    return simulatedSpeech(elapsed);
  }, []);

  // Dictation flow demo state
  const [dictating, setDictating] = useState(false);
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const draftPrefixRef = useRef("");
  const wordIndexRef = useRef(0);
  const dictationStartRef = useRef(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const stopButtonRef = useRef<HTMLButtonElement>(null);

  const getDictationLevel = useCallback(() => {
    const elapsed = (performance.now() - dictationStartRef.current) / 1000;
    return simulatedSpeech(elapsed);
  }, []);

  useEffect(() => {
    if (!dictating) return;
    stopButtonRef.current?.focus();
    const timer = window.setInterval(() => {
      const next = wordIndexRef.current + 1;
      if (next > SCRIPT.length) {
        wordIndexRef.current = 0;
        draftPrefixRef.current = "";
        return;
      }
      wordIndexRef.current = next;
      const prefix = draftPrefixRef.current;
      const spoken = SCRIPT.slice(0, next).join(" ");
      setDraft(prefix ? prefix + " " + spoken : spoken);
    }, 280);
    return () => window.clearInterval(timer);
  }, [dictating]);

  function startDictation() {
    setSent(null);
    draftPrefixRef.current = draft.trim();
    wordIndexRef.current = 0;
    dictationStartRef.current = performance.now();
    setDictating(true);
  }

  function stopDictation() {
    setDictating(false);
    textareaRef.current?.focus();
  }

  function submitDraft() {
    const text = draft.trim();
    setDictating(false);
    if (!text) return;
    setSent(text);
    setDraft("");
    draftPrefixRef.current = "";
    wordIndexRef.current = 0;
  }

  return (
    <div className="waveform-demo stack">
      <div className="waveform-section">
        <div className="waveform-head">
          <h3>Standalone</h3>
          <div className="row">
            <ButtonGroup aria-label="Waveform input signal">
              {(
                [
                  ["speech", "Speech"],
                  ["steady", "Steady"],
                  ["quiet", "Quiet"],
                  ["paused", "Paused"],
                ] as const
              ).map(([id, text]) => (
                <Button key={id} size="sm" aria-pressed={signal === id} onClick={() => setSignal(id)}>
                  {text}
                </Button>
              ))}
            </ButtonGroup>
            <ButtonGroup aria-label="Waveform colors" className="display-keys">
              {WAVEFORM_STYLES.map((choice) => (
                <Button
                  key={choice.id}
                  size="sm"
                  aria-pressed={palette.id === choice.id}
                  aria-label={choice.name}
                  title={choice.name}
                  onClick={() => setPalette(choice)}
                >
                  <svg
                    viewBox="0 0 30 16"
                    width="30"
                    height="16"
                    aria-hidden="true"
                    data-swatch={choice.id}
                    style={choice.swatchStyle}
                  >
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
          </div>
        </div>
        <div className={palette.solid ? "waveform-well solid" : "waveform-well"}>
          <Waveform
            active={signal !== "paused"}
            getLevel={getStandaloneLevel}
            height={palette.solid ? 76 : 56}
            {...palette.props}
            label="Standalone sine waveform preview"
          />
        </div>
      </div>

      <div className="waveform-section">
        <div className="waveform-head">
          <h3>Dictation flow</h3>
        </div>
        <div className="waveform-composer">
          <textarea
            ref={textareaRef}
            className="waveform-textarea"
            aria-label="Dictated prompt"
            rows={2}
            placeholder="Message the orchestrator…"
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
          />
          <div className={dictating ? "waveform-bar dictating" : "waveform-bar"}>
            {dictating ? (
              <>
                <div className="waveform-slot">
                  <Waveform
                    active={dictating}
                    getLevel={getDictationLevel}
                    height={29}
                    label="Live dictation waveform"
                  />
                </div>
                <Button
                  ref={stopButtonRef}
                  size="sm"
                  shape="square"
                  aria-label="Stop dictation"
                  title="Stop dictation"
                  onClick={stopDictation}
                >
                  <StopIcon size={13} weight="fill" aria-hidden />
                </Button>
                <Button
                  size="sm"
                  shape="square"
                  variant="primary"
                  aria-label="Send message"
                  title="Send message"
                  disabled={!draft.trim()}
                  onClick={submitDraft}
                >
                  <ArrowUpIcon size={14} weight="bold" aria-hidden />
                </Button>
              </>
            ) : (
              <div className="waveform-idle-actions">
                <Button
                  size="sm"
                  shape="square"
                  aria-label="Start dictation"
                  title="Start dictation"
                  onClick={startDictation}
                >
                  <MicrophoneIcon size={15} aria-hidden />
                </Button>
                <Button
                  size="sm"
                  shape="square"
                  variant="primary"
                  aria-label="Send message"
                  title="Send message"
                  disabled={!draft.trim()}
                  onClick={submitDraft}
                >
                  <ArrowUpIcon size={14} weight="bold" aria-hidden />
                </Button>
              </div>
            )}
          </div>
        </div>
        <output className="waveform-sent" hidden={!sent}>
          {sent ? (
            <>
              Sent: <span>{sent}</span>
            </>
          ) : null}
        </output>
      </div>

      <div className="waveform-section">
        <div className="waveform-head">
          <h3>Props</h3>
        </div>
        {/* Keyboard users need focus access to scroll wide read-only tables on narrow screens. */}
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
        <section className="waveform-props" tabIndex={0} aria-label="Waveform props">
          <Table aria-label="Waveform props">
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
        <section className="waveform-props" tabIndex={0} aria-label="Waveform CSS tokens">
          <Table aria-label="Waveform CSS tokens">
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
