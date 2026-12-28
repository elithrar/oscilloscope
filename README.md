# [Oscilloscope](https://oscilloscope.questionable.services/)

Oscilloscope is a Kumo theme for technical, data-first websites.

[![Six channels, three traces and a 1 ms timebase in Oscilloscope](docs/screenshots/instrument.png)](https://oscilloscope.questionable.services/)

- Compact controls, tabular figures and a blue display borrowed from the lab bench.
- Light and dark modes for every [Kumo](https://kumo-ui.com/) component.
- Fira Mono ships with the theme. [Chart and map presets](docs/charts.md) are optional.

<img src="docs/screenshots/radio.png" width="49%" alt="Trigger and coupling controls in light mode" /> <img src="docs/screenshots/slider.png" width="49%" alt="Gain and gate sliders in dark mode" />

## Install

In a React app with a bundler that supports CSS imports, install from the tip of `main`.

```sh
npm install @cloudflare/kumo@2.22.0 @phosphor-icons/react github:elithrar/oscilloscope#main
```

```sh
pnpm add @cloudflare/kumo@2.22.0 @phosphor-icons/react github:elithrar/oscilloscope#main
```

Set `<html data-theme="oscilloscope">` so menus and dialogs inherit the theme too.
Add `data-mode="dark"` to the same element for dark mode.

```tsx
import { useState } from "react";
import { Button, Slider } from "@cloudflare/kumo";
import "oscilloscope/styles.css";

export function Gain() {
  const [gain, setGain] = useState(0);

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <Slider label="Gain / dB" min={-12} max={12} value={gain} onValueChange={setGain} />
      <Button onClick={() => setGain(0)}>Reset</Button>
    </div>
  );
}
```

Already importing Kumo's CSS? Import `oscilloscope/theme.css` after it instead.

Try the [instrument](https://oscilloscope.questionable.services/) or browse the [component catalogue](https://oscilloscope.questionable.services/components/). Press **⌘ K** or **Ctrl K** in the catalogue to jump to an example.

Run `npm ci && npm run dev` from a clone to try it locally.
