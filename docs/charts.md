# Charts and maps

Canvas text and strokes need explicit colors. Install `echarts@6` and pass the themed engine to Kumo. Keep the engine outside the component so React can reuse it.

```tsx
import { Chart } from "@cloudflare/kumo/components/chart";
import { BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import * as core from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { axis, chart, withOscilloscope } from "oscilloscope/charts";
import "oscilloscope/styles.css";

core.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer]);
const engine = withOscilloscope(core);

export function Peaks() {
  return (
    <div className="osc-display">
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

Use `traces` to match series colors to a legend. Spread `timeseries`, `sankey`, `bubbles`, `regions` or `globe` onto the corresponding Kumo component inside `.osc-display`. Pass explicit overrides after the preset.

The blue display keeps the same palette in both page modes. Leave the chart’s `isDarkMode` setting fixed when switching the page theme. If a chart needs to switch palettes, use `key={mode}` with `isDarkMode={mode === "dark"}` on that chart. This remounts it, resetting local interactions and avoiding [Kumo 2.22.0’s stale resize observer](https://github.com/cloudflare/kumo/pull/1065).

See the [charts](../demo/Charts.tsx), [maps](../demo/Maps.tsx) and [ECharts registration](../demo/engine.ts) in the sampler.
