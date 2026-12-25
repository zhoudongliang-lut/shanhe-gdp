<script setup lang="ts">
import { palette, sub, k, fmt, base } from "../model";
defineProps<{ small?: boolean }>();
const labels = [
  ["< 1", "1–2", "2–4", "4–8", "≥ 8"],
  [
    "低 40% 以上",
    "低 20–40%",
    "低 0–20%",
    "高 0–20%",
    "高 20–60%",
    "高 60% 以上",
  ],
];
</script>
<template>
  <div :id="small ? 'key' : 'legend'">
    <b>{{
      k ? "全国 " + fmt(base) + " 元" : small || sub ? "千亿元" : "万亿元"
    }}</b>
    <span v-for="(label, t) in [...labels[k], '暂无']" :key="label"
      ><i :style="{ background: palette[k][t] || '#d7dfe4' }"></i
      >{{ label }}</span
    >
    <div v-if="small">
      各图独立缩放，比例尺不同。点击城市查看详情。统计比例仅计有数据的地区。
    </div>
    <span v-else>标注单位 · {{ k ? "万元/人" : "亿元" }}</span>
  </div>
</template>
