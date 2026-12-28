// Canvas doesn't inherit the document's CSS. Use these options with Kumo's
// chart components inside .osc-display. No ECharts or React runtime required.
export const traces = ["#fffdf0", "#ffdf72", "#81f5ed", "#ffae96", "#e4baff", "#aeffaf"];
const text = { color: "#f3f6ff", fontFamily: '"Fira Mono", monospace', fontSize: 12 };
const rule = { color: "rgba(239,246,255,0.36)", width: 1 };

export const axis = {
  axisLabel: { ...text, textBorderWidth: 2, textBorderColor: "#092487" },
  nameTextStyle: text,
  axisTick: { lineStyle: rule },
  axisLine: { lineStyle: rule },
  splitLine: { show: true, lineStyle: rule },
};

export const chart = {
  color: traces,
  textStyle: text,
  backgroundColor: "transparent",
  animation: false,
  grid: { left: 48, top: 16, right: 28, bottom: 32 },
  tooltip: {
    className: "osc-chart-tooltip",
    confine: true,
    backgroundColor: "#102ca0",
    borderColor: "#f3f6ff",
    borderWidth: 1,
    padding: [5, 9],
    textStyle: text,
    extraCssText: "border-radius:0;box-shadow:2px 2px #051a6f70",
  },
};

export const timeseries = { isDarkMode: true, gradient: false };
export const sankey = { isDarkMode: true, nodeWidth: 10, nodePadding: 16, linkOpacity: 0.32, right: 76 };
export const bubbles = {
  projection: null,
  isDarkMode: false,
  bubbleColor: traces[1],
  bubbleBorderColor: "#102ca0",
  bubbleBorderWidth: 1,
};
export const regions = {
  projection: null,
  isDarkMode: true,
  colorRange: ["#224ebe", "#619cf1", "#83e4eb", "#fff8ba"],
  noDataColor: "#1034ad",
};
export const globe = {
  isDarkMode: true,
  oceanColor: "#143dcd",
  landColor: "#c8deff",
  markerColor: traces[1],
  showGraticule: true,
  autoRotate: false,
};

// Pass the returned module to Kumo's echarts prop. This uses ECharts' public
// theme argument, leaving unrelated charts and global themes untouched.
/** @param {typeof import("echarts/core")} echarts
 *  @returns {typeof import("echarts/core")} */
export function withOscilloscope(echarts) {
  const theme = {
    darkMode: true,
    backgroundColor: "transparent",
    textStyle: text,
    valueAxis: axis,
    categoryAxis: axis,
    timeAxis: axis,
    tooltip: chart.tooltip,
    line: { lineStyle: { width: 1.5 }, symbolSize: 5 },
    sankey: { label: { textBorderWidth: 3, textBorderColor: "#082477" } },
    animation: false,
  };
  return {
    ...echarts,
    init(element, _defaultTheme, options) {
      return echarts.init(element, theme, options);
    },
  };
}
