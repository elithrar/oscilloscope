/** @param {typeof import("echarts/core")} echarts
 *  @returns {typeof import("echarts/core")} */
export function withOscilloscope(echarts: typeof import("echarts/core")): typeof import("echarts/core");
export const traces: string[];
export namespace axis {
  export namespace axisLabel {
    let textBorderWidth: number;
    let textBorderColor: string;
    let color: string;
    let fontFamily: string;
    let fontSize: number;
  }
  export { text as nameTextStyle };
  export namespace axisTick {
    export { rule as lineStyle };
  }
  export namespace axisLine {
    export { rule as lineStyle };
  }
  export namespace splitLine {
    export let show: boolean;
    export { rule as lineStyle };
  }
}
export namespace chart {
  export { traces as color };
  export { text as textStyle };
  export let backgroundColor: string;
  export let animation: boolean;
  export namespace grid {
    let left: number;
    let top: number;
    let right: number;
    let bottom: number;
  }
  export namespace tooltip {
    export let className: string;
    export let confine: boolean;
    let backgroundColor_1: string;
    export { backgroundColor_1 as backgroundColor };
    export let borderColor: string;
    export let borderWidth: number;
    export let padding: number[];
    export { text as textStyle };
    export let extraCssText: string;
  }
}
export namespace timeseries {
  let isDarkMode: boolean;
  let gradient: boolean;
}
export namespace sankey {
  let isDarkMode_1: boolean;
  export { isDarkMode_1 as isDarkMode };
  export let nodeWidth: number;
  export let nodePadding: number;
  export let linkOpacity: number;
  let right_1: number;
  export { right_1 as right };
}
export namespace bubbles {
  export let projection: null;
  let isDarkMode_2: boolean;
  export { isDarkMode_2 as isDarkMode };
  export let bubbleColor: string;
  export let bubbleBorderColor: string;
  export let bubbleBorderWidth: number;
}
export namespace regions {
  let projection_1: null;
  export { projection_1 as projection };
  let isDarkMode_3: boolean;
  export { isDarkMode_3 as isDarkMode };
  export let colorRange: string[];
  export let noDataColor: string;
}
export namespace globe {
  let isDarkMode_4: boolean;
  export { isDarkMode_4 as isDarkMode };
  export let oceanColor: string;
  export let landColor: string;
  export let markerColor: string;
  export let showGraticule: boolean;
  export let autoRotate: boolean;
}
declare namespace text {}
declare namespace rule {
  let color_1: string;
  export { color_1 as color };
  export let width: number;
}
export {};
