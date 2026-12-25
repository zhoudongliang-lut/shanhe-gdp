import * as echarts from "echarts/core";
import { MapChart, LineChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import { LabelLayout } from "echarts/features";
import { ref, onMounted, onBeforeUnmount, watchEffect } from "vue";
echarts.use([
  MapChart,
  LineChart,
  GridComponent,
  TooltipComponent,
  CanvasRenderer,
  LabelLayout,
]);
export { echarts };
export function useChart(render: (chart: echarts.ECharts) => void) {
  const el = ref<HTMLElement>();
  let chart: echarts.ECharts;
  const observer = new ResizeObserver(() => {
    chart.resize();
    render(chart);
  });
  onMounted(() => {
    chart = echarts.init(el.value!);
    observer.observe(el.value!);
    watchEffect(() => render(chart), { flush: "post" });
  });
  onBeforeUnmount(() => {
    observer.disconnect();
    chart.dispose();
  });
  return { el, instance: () => chart };
}
