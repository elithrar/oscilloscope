import { useState } from "react";
import {
  Chart,
  ChartLegend,
  SankeyChart,
  TimeseriesChart,
  type TimeseriesData,
} from "@cloudflare/kumo/components/chart";
import { createChartTheme, sankey, timeseries, traces, type ChartColors } from "oscilloscope/charts";
import { engine } from "./engine";
import { reference, voltage } from "./signals";

const data: TimeseriesData[] = reference.slice(0, 3).map((c) => ({
  name: "CH " + (c.id + 1),
  color: traces[c.id] ?? "#fff",
  data: Array.from({ length: 121 }, (_, i) => [i * 1000, voltage(c, i / 12)]),
}));

type PlotProps = { height: number } & ChartColors;

const wave = Array.from({ length: 201 }, (_, i) => {
  const ms = i / 20;
  return [ms, voltage(reference[0]!, ms)];
});

export function Waveform({ height, ...colors }: PlotProps) {
  const { display, chart, axis } = createChartTheme(colors);
  return (
    <div {...display}>
      <Chart
        echarts={engine}
        height={height}
        options={{
          ...chart,
          grid: { ...chart.grid, left: 32, right: 20 },
          aria: {
            enabled: true,
            label: { description: "Channel 1. 200 Hz sine wave, 3.2 V peak, over ten milliseconds." },
          },
          xAxis: {
            ...axis,
            type: "value",
            min: 0,
            max: 10,
            interval: 2,
            axisLine: { ...axis.axisLine, onZero: false },
          },
          yAxis: { ...axis, type: "value", min: -4, max: 4, interval: 2 },
          tooltip: {
            ...chart.tooltip,
            trigger: "axis",
            valueFormatter: (v) => Number(v).toFixed(2) + " V",
          },
          series: [{ type: "line", name: "CH 1", data: wave, showSymbol: false }],
        }}
      />
    </div>
  );
}

export function Amplitudes({ height, ...colors }: PlotProps) {
  const { display, chart, axis } = createChartTheme(colors);
  return (
    <div {...display}>
      <Chart
        echarts={engine}
        height={height}
        options={{
          ...chart,
          grid: { ...chart.grid, left: 36, right: 12 },
          aria: { enabled: true, label: { description: "Peak voltage of the six channels." } },
          xAxis: { ...axis, type: "category", data: reference.map((c) => "CH" + (c.id + 1)) },
          yAxis: { ...axis, type: "value", min: 0, max: 4, interval: 1 },
          tooltip: { ...chart.tooltip, valueFormatter: (v) => v + " V" },
          series: [
            {
              type: "bar",
              name: "Peak voltage",
              data: reference.map((c) => c.amplitude),
              barMaxWidth: 36,
            },
          ],
        }}
      />
    </div>
  );
}

export function History({ height }: { height: number }) {
  const [visible, setVisible] = useState(data.map(() => true));
  const active = data.filter((_, i) => visible[i]);
  const showAll = active.length < data.length;
  return (
    <div className="osc-display">
      {active.length ? (
        <TimeseriesChart
          {...timeseries}
          height={height}
          echarts={engine}
          data={active}
          optionUpdateBehavior={{ notMerge: true }}
          ariaDescription={
            "Two minutes of samples. Visible channels: " + active.map((c) => c.name).join(", ")
          }
          tooltipTimestampFormat={(v) => (v / 1000).toFixed(0) + " s"}
          xAxisTickCount={4}
          yAxisTickCount={4}
          xAxisTickFormat={(v) => v / 1000 + "s"}
          yAxisTickFormat={(v) => v.toFixed(0)}
          tooltipValueFormat={(v) => v.toFixed(2) + " V"}
        />
      ) : (
        <output className="chart-off" style={{ height }}>
          All channels off
        </output>
      )}
      <div className="chart-legend">
        {data.map((series, i) => (
          <ChartLegend.SmallItem
            key={series.name}
            name={series.name}
            color={series.color}
            value={visible[i] ? reference[i]?.amplitude + " V" : "Off"}
            inactive={!visible[i]}
            onClick={() => setVisible(visible.map((on, index) => (index === i ? !on : on)))}
          />
        ))}
        <ChartLegend.LargeItem
          name={showAll ? "Show all" : "Hide all"}
          color="#ffae96"
          value={String(active.length)}
          unit="/ 3"
          onClick={() => setVisible(data.map(() => showAll))}
        />
      </div>
    </div>
  );
}

export function Distribution({ height }: { height: number }) {
  return (
    <figure
      className="osc-display"
      aria-label="Channel traffic split between raw samples and filtered output"
    >
      <SankeyChart
        {...sankey}
        height={height}
        echarts={engine}
        nodes={["CH 1", "CH 2", "CH 3", "Raw", "Filtered"].map((name, i) => ({
          name,
          color: traces[i],
        }))}
        links={[
          { source: 0, target: 3, value: 24 },
          { source: 0, target: 4, value: 12 },
          { source: 1, target: 4, value: 18 },
          { source: 1, target: 3, value: 10 },
          { source: 2, target: 3, value: 12 },
        ]}
      />
    </figure>
  );
}
