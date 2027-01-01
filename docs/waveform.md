# Waveform

`Waveform` from `oscilloscope/waveform` renders a lightweight, transparent, rightward-flowing sine wave over faint vertical grid lines and a single horizontal center axis. It draws on a single DPR-aware `<canvas>` with zero per-frame React re-renders and zero extra dependencies beyond React.

```tsx
import { Waveform } from "oscilloscope/waveform";
import "oscilloscope/styles.css";

export function LiveMic({ analyser, listening }: { analyser: AnalyserNode | null; listening: boolean }) {
  return <Waveform active={listening} analyser={analyser} height={29} label="Live dictation waveform" />;
}
```

## Feeding input levels

Pass whichever signal source fits your caller (checked in priority order):

1. `analyser` — a Web Audio `AnalyserNode`; sampled directly inside `requestAnimationFrame` with a reusable typed array and RMS perceptual curve.
2. `getLevel` — a `() => number` callback returning `0..1` per frame without re-rendering React.
3. `level` — a controlled or static `0..1` number.

When `active` is `false`, `document.hidden` is `true`, or `prefers-reduced-motion: reduce` is enabled, the animation loop pauses automatically to save CPU.

## Styling and overrides

By default the surface is transparent (`--osc-waveform-bg: transparent`) and uses Oscilloscope's chart blue (`#143dcd` in light mode, `#7da4ff` in dark mode) with faint vertical divisions and a moderate center baseline. Override colors with props (`color`, `backgroundColor`, `gridColor`, `axisColor`) or CSS custom properties on the component or any ancestor:

```css
.custom-wave {
  --osc-waveform-bg: #000000;
  --osc-waveform-color: #64ff91;
  --osc-waveform-grid: #21603b;
  --osc-waveform-axis: #348f5a;
}
```

## Props

| Prop              | Type                      | Default                | Description                                                                 |
| ----------------- | ------------------------- | ---------------------- | --------------------------------------------------------------------------- |
| `active`          | `boolean`                 | `true`                 | Runs the animation loop and input sampling while `true`.                    |
| `analyser`        | `AnalyserNode \| null`    | `null`                 | Web Audio `AnalyserNode` sampled directly per animation frame.              |
| `getLevel`        | `() => number`            | —                      | Per-frame `0..1` amplitude callback without React re-renders.               |
| `level`           | `number`                  | —                      | Static or controlled `0..1` input amplitude.                                |
| `divisions`       | `number`                  | `10`                   | Horizontal grid intervals (`divisions - 1` vertical lines; `0` hides them). |
| `cycles`          | `number`                  | `5.5`                  | Sine cycles displayed across the width.                                     |
| `speed`           | `number`                  | `1.5`                  | Rightward travel speed in cycles per second.                                |
| `strokeWidth`     | `number`                  | `1.6`                  | Sine trace stroke width in CSS pixels.                                      |
| `color`           | `string`                  | `--osc-waveform-color` | Override trace stroke color.                                                |
| `backgroundColor` | `string`                  | `--osc-waveform-bg`    | Override surface background color (`transparent` by default).               |
| `gridColor`       | `string`                  | `--osc-waveform-grid`  | Override faint vertical grid color.                                         |
| `axisColor`       | `string`                  | `--osc-waveform-axis`  | Override center horizontal baseline color.                                  |
| `height`          | `CSSProperties["height"]` | `3rem`                 | CSS height or pixels; defaults to `3rem` via CSS unless overridden.         |
| `label`           | `string`                  | —                      | Accessible label (`role="img"`); hidden from assistive tech when omitted.   |
| `id`              | `string`                  | —                      | Element ID on the `.osc-waveform` wrapper.                                  |
| `className`       | `string`                  | —                      | Appended to `.osc-waveform`.                                                |
| `style`           | `CSSProperties`           | —                      | Inline style overrides including CSS custom properties.                     |

See the interactive [standalone and dictation flow examples](../demo/Waveform.tsx) in the catalogue under **Inputs → Oscilloscope Waveform**.
