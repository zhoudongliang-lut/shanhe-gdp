<script setup lang="ts">
import { ref, watch } from "vue";
import { useChart, type echarts } from "../charts";
import { prepare, centers, ratios, isMunicipality } from "../geo";
import {
  names,
  db,
  years,
  y,
  k,
  fmt,
  val,
  mark,
  shade,
  delta,
  labels as showNumbers,
} from "../model";
const props = defineProps<{
  id: string;
  focus: string;
  small?: boolean;
  overlay?: Record<
    string,
    { value: number | null; color: string; text: string; tip: string }
  >;
}>();
const emit = defineEmits<{ select: [id: string] }>();
const ready = ref(""),
  error = ref(false);
watch(
  () => props.id,
  async (id) => {
    ready.value = "";
    error.value = false;
    try {
      await prepare(id);
      if (props.id === id) ready.value = id;
    } catch {
      if (props.id === id) error.value = true;
    }
  },
  { immediate: true },
);
const { el, instance } = useChart((chart) => {
  if (!ready.value) {
    chart.clear();
    return;
  }
  paint(chart, ready.value, props.focus, !!props.small);
});
function tooltip({ name: i }: { name: string }) {
  if (!names[i]) return "";
  if (props.overlay)
    return names[i] + "\n" + (props.overlay[i]?.tip || "无可比数据");
  const [g, h, n] = db[i]?.[y.value] || [];
  return [
    names[i] + " · " + years[y.value] + " 年",
    "GDP  " + fmt(g) + " 亿元",
    "人均  " + fmt(h) + " 元",
    "相对全国  " + delta(h),
    n || "暂无同口径数据",
  ].join("\n");
}
let unbind: (() => void) | undefined;
function paint(
  chart: echarts.ECharts,
  id: string,
  focus: string,
  small: boolean,
) {
  const codes = Object.keys(centers[id]);
  const chartKey = (i: string) => "region-" + i;
  const cityScale = id !== "10" && !isMunicipality(id);
  const w = chart.getWidth(),
    compact = small || w < 550;
  const labels = showNumbers.value && !compact;
  const points = codes.map((i) => {
    const selected = i === focus,
      muted = focus.length === 6 && !selected && small;
    return {
      name: i,
      value: props.overlay ? props.overlay[i]?.value : val(i),
      itemStyle: {
        areaColor:
          i === "jd"
            ? "#638697"
            : props.overlay
              ? props.overlay[i]?.color || "#d7dfe4"
              : shade(i, small || cityScale),
        opacity: muted ? 0.38 : 1,
        borderWidth: selected ? 2.6 : i === "jd" ? 0 : 0.8,
        borderColor: selected ? "#102b39" : "white",
      },
      label: {
        show: i !== "jd" && (!muted || selected),
        fontWeight: selected ? 800 : 550,
        fontSize: selected ? 15 : compact ? 12 : 14,
      },
    };
  });
  chart.setOption(
    {
      animation: false,
      tooltip: {
        renderMode: "richText",
        trigger: "item",
        confine: true,
        formatter: tooltip,
        backgroundColor: "#12333cf5",
        borderWidth: 0,
        textStyle: { color: "#fff", fontSize: 13 },
        extraCssText: "max-width:210px;white-space:normal;line-height:1.65",
      },
      series: [
        {
          type: "map",
          map: chartKey(id),
          aspectScale: 1,
          layoutCenter: ["50%", "50%"],
          layoutSize:
            Math.min(
              w / Math.min(1, ratios[id]),
              chart.getHeight() * Math.max(1, ratios[id]),
            ) * 0.93,
          roam: true,
          scaleLimit: { min: 1, max: 9 },
          selectedMode: false,
          label: {
            show: true,
            color: "#102e38",
            textBorderWidth: 3,
            textBorderColor: "#fffffff0",
            formatter: ({ name: i }: { name: string }) => {
              if (props.overlay)
                return (
                  (names[i] || "") +
                  (labels && props.overlay[i]
                    ? "\n" + props.overlay[i].text
                    : "")
                );
              const v = val(i);
              return (
                (names[i] || "") +
                (labels && v
                  ? "\n" +
                    (k.value ? (v / 10000).toFixed(2) : Math.round(v)) +
                    mark(i)
                  : "")
              );
            },
          },
          labelLayout: { hideOverlap: true },
          emphasis: {
            label: { color: "#112d37", show: true },
            itemStyle: {
              borderColor: "#113d48",
              borderWidth: 2,
              areaColor: undefined,
            },
          },
          data: points,
        },
      ],
    },
    true,
  );
  // ECharts map labels are silent by default. Prefer a label hit over a nearby polygon.
  const zr = chart.getZr();
  unbind?.();
  chart.off("click");
  let hit = "";
  chart.on("click", (event) => {
    hit = event.name;
  });
  const onClick = (ev: { offsetX: number; offsetY: number }) => {
    const { offsetX: x, offsetY: y } = ev;
    let i = null,
      best = Infinity;
    for (const [code, cp] of Object.entries(centers[id])) {
      if (!names[code] || (small && focus.length === 6 && code !== focus))
        continue;
      const spot = chart.convertToPixel({ seriesIndex: 0 }, cp);
      if (!spot) continue;
      const dx = Math.abs(spot[0] - x),
        dy = Math.abs(spot[1] - y),
        dist = dx * dx + dy * dy;
      if (
        dx <= names[code].length * (compact ? 6 : 7) &&
        dy <= (labels ? 14 : 7) &&
        dist < best
      ) {
        best = dist;
        i = code;
      }
    }
    if (!i) i = hit;
    hit = "";
    if (!i || !db[i]) return;
    emit("select", i);
  };
  zr.on("click", onClick);
  unbind = () => zr.off("click", onClick);
}
function zoom(f: number) {
  const chart = instance();
  if (!ready.value) return;
  if (!f) return paint(chart, props.id, props.focus, !!props.small);
  chart.dispatchAction({
    type: "geoRoam",
    componentType: "series",
    seriesIndex: 0,
    zoom: f,
    originX: chart.getWidth() / 2,
    originY: chart.getHeight() / 2,
  });
}
</script>
<template>
  <div
    :id="small ? undefined : 'canvas'"
    :class="{ south: id === '10' || id === '46' }"
  >
    <div
      ref="el"
      :id="small ? undefined : 'map'"
      :class="{ mini: small }"
      aria-label="交互经济地图"
    ></div>
    <span v-if="error">地图加载失败，请刷新重试</span>
    <div v-if="!small" class="tools">
      <button aria-label="放大" @click="zoom(1.35)">＋</button
      ><button aria-label="缩小" @click="zoom(0.74)">−</button
      ><button @click="zoom(0)">复位</button>
    </div>
  </div>
</template>
