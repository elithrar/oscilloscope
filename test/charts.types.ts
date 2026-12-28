import type { CSSProperties } from "react";
import { axis, chart, createChartTheme, type ChartColors } from "oscilloscope/charts";

const colors = { backgroundColor: "black", traceColors: ["lime"] } as const satisfies ChartColors;
const custom = createChartTheme(colors);
custom.display.style satisfies CSSProperties;
custom.chart.color satisfies string[];
chart.textStyle.fontFamily satisfies string;
axis.nameTextStyle.fontSize satisfies number;

// @ts-expect-error Each series takes its own color.
createChartTheme({ traceColors: "lime" });
// @ts-expect-error The display and the canvas use concrete color strings.
createChartTheme({ backgroundColor: 0 });
