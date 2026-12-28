# Charts and maps

Canvas text and strokes need explicit colors. Install `echarts@6` and pass the themed engine to Kumo. Keep the engine outside the component so React can reuse it.

```tsx
import { Chart } from "@cloudflare/kumo/components/chart";
import { BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import * as core from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { createChartTheme, withOscilloscope, type ChartColors } from "oscilloscope/charts";
import "oscilloscope/styles.css";

core.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer]);
const engine = withOscilloscope(core);

export function Peaks(colors: ChartColors) {
  const { display, chart, axis } = createChartTheme(colors);
  return (
    <div {...display}>
      <Chart
        echarts={engine}
        height={240}
        options={{
          ...chart,
          xAxis: { ...axis, type: "category", data: ["CH 1", "CH 2", "CH 3"] },
          yAxis: { ...axis, type: "value" },
          series: [{ type: "bar", name: "Peak voltage", data: [3.2, 1.8, 2.4] }],
        }}
      />
    </div>
  );
}
```

Each chart can have its own [display colors](https://oscilloscope.questionable.services/#components/charts/Chart). The default is blue.

```tsx
<Peaks backgroundColor="#000000" foregroundColor="#64ff91" gridColor="#21603b" />
<Peaks backgroundColor="#c41821" foregroundColor="#ffffff" gridColor="#ee7276" />
```

`backgroundColor` sets the display, canvas and tooltip. Pair it with a contrasting `foregroundColor` for labels and traces. Override the grid with `gridColor` or give each series a color with `traceColors={["lime", "gold"]}`. Use concrete colors that canvas can draw. Change these props without remounting the chart.

Use `chart.color` for a matching legend. The standalone `chart`, `axis` and `traces` exports use the default display. For shared engine defaults, pass the same colors as the second argument to `withOscilloscope(core, colors)`. Explicit Kumo and series options take precedence.

Spread `timeseries`, `sankey`, `bubbles`, `regions` or `globe` onto the corresponding Kumo component inside `.osc-display`. Pass explicit overrides after the preset.

Keep `isDarkMode` fixed when switching the page theme. If the chart must change Kumo’s `isDarkMode` itself, use `key={mode}` with `isDarkMode={mode === "dark"}` on that chart. This remounts it, resetting local interactions and avoiding [Kumo 2.22.0’s stale resize observer](https://github.com/cloudflare/kumo/pull/1065).

See the [charts](../demo/Charts.tsx), [maps](../demo/Maps.tsx) and [ECharts registration](../demo/engine.ts) in the sampler.
