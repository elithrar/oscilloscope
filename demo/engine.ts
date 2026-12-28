import * as core from "echarts/core";
import { BarChart, LineChart, MapChart, SankeyChart, ScatterChart } from "echarts/charts";
import {
  AriaComponent,
  BrushComponent,
  GridComponent,
  GeoComponent,
  LegendComponent,
  MarkLineComponent,
  TooltipComponent,
  ToolboxComponent,
  VisualMapComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import { withOscilloscope } from "oscilloscope/charts";

core.use([
  BarChart,
  LineChart,
  MapChart,
  SankeyChart,
  ScatterChart,
  AriaComponent,
  BrushComponent,
  GridComponent,
  GeoComponent,
  LegendComponent,
  MarkLineComponent,
  TooltipComponent,
  ToolboxComponent,
  VisualMapComponent,
  CanvasRenderer,
]);
export const engine = withOscilloscope(core);
