<script setup lang="ts">
import { useChart } from "../charts";
import { tones, years, group, names, val } from "../model";
const { el } = useChart((chart) => {
  chart.setOption(
    {
      animation: false,
      color: tones,
      grid: { left: 12, right: 28, top: 25, bottom: 16, containLabel: true },
      tooltip: { trigger: "axis", confine: true },
      xAxis: { type: "category", data: years, boundaryGap: false },
      yAxis: { type: "value", splitLine: { lineStyle: { color: "#e0e9e9" } } },
      series: group.value.map((i) => ({
        type: "line",
        name: names[i],
        symbol: "circle",
        symbolSize: 8,
        data: years.map((_, j) => val(i, j)),
        connectNulls: false,
      })),
    },
    true,
  );
});
</script>
<template><div ref="el" id="trend"></div></template>
