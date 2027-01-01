import { createElement } from "react";
import { Waveform, type WaveformProps } from "oscilloscope/waveform";

const base = {
  active: true,
  level: 0.4,
  divisions: 10,
  cycles: 5.5,
  speed: 1.5,
  strokeWidth: 1.6,
  height: 29,
  color: "#143dcd",
  backgroundColor: "transparent",
  gridColor: "rgba(20, 61, 205, 0.14)",
  axisColor: "rgba(20, 61, 205, 0.30)",
  label: "Live dictation waveform",
} satisfies WaveformProps;

createElement(Waveform);
createElement(Waveform, base);
createElement(Waveform, { getLevel: () => 0.5, height: "3rem" });
createElement(Waveform, { analyser: null, active: false });
// @ts-expect-error Square wave option was intentionally removed; Waveform is sine-only.
createElement(Waveform, { wave: "square" });
// @ts-expect-error level must be a number.
createElement(Waveform, { level: "loud" });
