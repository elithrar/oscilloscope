import { createChartTheme, type ChartColors } from "oscilloscope/charts";

export const phosphor = {
  backgroundColor: "#000000",
  foregroundColor: "#64ff91",
  gridColor: "#21603b",
};

export const red = {
  backgroundColor: "#c41821",
  foregroundColor: "#ffffff",
  gridColor: "#ee7276",
};

function palette(name: string, colors?: ChartColors) {
  const { display } = createChartTheme(colors);
  return { name, style: display.style };
}

export const blue = palette("Blue");
export const palettes = [blue, palette("Green on black", phosphor), palette("White on red", red)];
