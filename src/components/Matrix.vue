<script setup lang="ts">
import { computed, ref } from "vue";
import { ScatterChart } from "echarts/charts";
import { MarkLineComponent } from "echarts/components";
import { useChart, echarts } from "../charts";
import { city, urban, pc, gdp, median } from "../stats";
import { y, names, fmt, years, go, star, base } from "../model";
echarts.use([ScatterChart, MarkLineComponent]);
const trace = ref(true);
const sample = computed(() =>
  urban.filter((i) => pc(i, y.value) && gdp(i, y.value)),
);
const mid = computed(() => median(sample.value.map((i) => gdp(i, y.value)!)));
const regions = ["东北", "东部", "中部", "西部"],
  colors = ["#8457af", "#0b8874", "#4575bf", "#cc783e"];
function region(i: string) {
  const n = +i.slice(0, 2);
  return [21, 22, 23].includes(n)
    ? 0
    : [11, 12, 13, 31, 32, 33, 35, 37, 44, 46].includes(n)
      ? 1
      : [14, 34, 36, 41, 42, 43].includes(n)
        ? 2
        : 3;
}
const position = computed(() =>
  !sample.value.includes(city.value)
    ? "该年缺少数据"
    : (gdp(city.value, y.value)! >= mid.value ? "总量较高" : "总量较低") +
      " · " +
      (pc(city.value, y.value)! >= base.value ? "人均较高" : "人均较低"),
);
const { el } = useChart((chart) => {
  const j = y.value,
    id = city.value;
  const points = sample.value
    .map((i) => {
      const a = gdp(i, j)!,
        b = pc(i, j)!,
        focus = i === id;
      return {
        name: i,
        value: [a, b],
        symbolSize: Math.sqrt((a * 10000) / b) * 0.97,
        itemStyle: {
          color: colors[region(i)],
          opacity: focus ? 1 : 0.58,
          borderWidth: focus ? 3 : 1,
          borderColor: focus ? "#163139" : "#fff",
        },
        label: {
          show: focus,
          position: "top",
          formatter: names[i],
          fontWeight: 700,
          color: "#13383d",
          textBorderColor: "#fff",
          textBorderWidth: 3,
        },
      };
    })
    .sort((a, b) => Number(a.name === id) - Number(b.name === id));
  const trail = years.map((v, t) =>
    t <= j && gdp(id, t) && pc(id, t)
      ? {
          name: id,
          value: [gdp(id, t), pc(id, t)],
          label: {
            show: t === 0 && j !== 0,
            formatter: String(v),
            position: "bottom",
          },
        }
      : null,
  );
  chart.setOption(
    {
      animationDurationUpdate: 550,
      grid: { left: 52, bottom: 48, top: 32, right: 20 },
      xAxis: {
        type: "log",
        name: "GDP 总量 · 亿元（对数轴）",
        nameLocation: "middle",
        nameGap: 30,
        min: 10,
        max: 100000,
        axisLabel: { hideOverlap: true },
      },
      yAxis: {
        type: "value",
        name: "人均 GDP · 万元",
        nameGap: 15,
        axisLabel: { formatter: (n: number) => n / 10000 },
        splitLine: { lineStyle: { color: "#e5edee" } },
      },
      tooltip: {
        trigger: "item",
        confine: true,
        renderMode: "richText",
        formatter: ({
          name: i,
          value: [a, b],
        }: {
          name: string;
          value: number[];
        }) =>
          names[i] +
          " · " +
          years[j] +
          " 年\nGDP " +
          fmt(a) +
          " 亿元\n人均 " +
          fmt(b) +
          star(i) +
          " 元\n推算人口约 " +
          fmt(Math.round((a * 10000) / b)) +
          " 万人",
      },
      series: [
        {
          type: "scatter",
          data: points,
          markLine: {
            silent: true,
            symbol: "none",
            label: { show: false },
            lineStyle: { color: "#304f59", width: 1.6 },
            data: [{ xAxis: mid.value }, { yAxis: base.value }],
          },
        },
        {
          type: "line",
          silent: true,
          tooltip: { show: false },
          symbol: "circle",
          symbolSize: 6,
          labelLayout: { hideOverlap: true },
          itemStyle: { color: "#183d48" },
          data: trace.value ? trail : [],
          connectNulls: false,
        },
      ],
    },
    true,
  );
  chart.off("click");
  chart.on("click", (e) => {
    if (urban.includes(e.name)) go(e.name);
  });
});
</script>
<template>
  <section>
    <div class="flex">
      <h2>{{ names[city] }} · {{ position }}</h2>
      <label
        ><input type="checkbox" v-model="trace" /> 显示截至当年的轨迹</label
      >
    </div>
    <p class="note">
      纵向分界为样本 GDP 中位数 {{ fmt(mid) }} 亿元，横向分界为全国人均
      {{ fmt(base) }} 元。点击气泡切换城市。
    </p>
    <div class="controls">
      <b v-for="(s, i) in regions" :style="{ color: colors[i] }" :key="s"
        >● {{ s }}</b
      ><small>共 {{ sample.length }} 地</small>
    </div>
    <div ref="el" style="height: clamp(390px, 56vh, 640px)"></div>
    <div class="kpis">
      <div v-for="n in [3, 1, 2, 0]" :key="n">
        总量{{ n & 2 ? "高" : "低" }} · 人均{{ n & 1 ? "高" : "低"
        }}<b
          >{{
            sample.filter(
              (i) =>
                Number(gdp(i, y)! >= mid) * 2 + Number(pc(i, y)! >= base) === n,
            ).length
          }}
          地</b
        >
      </div>
    </div>
    <p class="note">
      气泡面积对应 GDP ÷ 人均 GDP
      反推的人口规模，受取整和口径差异影响。仅展示两项都有数据的地级地区和直辖市。分界值随年份变化，等于分界值归入较高组。
    </p>
  </section>
</template>
