<script setup lang="ts">
import { ref } from "vue";
import MapView from "./MapView.vue";
import Trend from "./Trend.vue";
import Metric from "./Metric.vue";
import Legend from "./Legend.vue";
import {
  group,
  go,
  jump,
  add,
  download,
  provs,
  names,
  years,
  y,
  k,
  cities,
  tones,
  fmt,
  val,
  mark,
  unit,
  base,
  db,
  trend,
  star,
  delta,
} from "../model";
const revision = ref(0);
function detail(i: string) {
  go(i);
  jump("atlas");
}
function select(e: Event) {
  const el = e.target as HTMLSelectElement;
  add(el.value);
  el.value = "";
}
function weights(i: string) {
  const list = cities(i),
    known = list.filter((j) => val(j) != null);
  if (!list.length)
    return i.length === 2
      ? "全市统一口径"
      : "在 " + names[i.slice(0, 2)] + " 内定位";
  if (!k.value) return known.length + " / " + list.length + " 地有总量";
  return known.length
    ? known.filter((j) => val(j)! > base.value).length +
        " / " +
        known.length +
        " 个地区高于全国人均" +
        (known.length < list.length
          ? " · 缺 " + (list.length - known.length) + " 地"
          : "")
    : "暂无同年人均数据";
}
</script>
<template>
  <section id="compare">
    <div class="flex">
      <h2>地区对比 <small>2021 – 2025</small></h2>
      <div class="controls">
        <select id="add" aria-label="添加对比地区" @change="select">
          <option value="">＋ 添加省市</option>
          <optgroup label="省级">
            <option v-for="i in provs" :key="i" :value="i">
              {{ names[i] }}
            </option>
          </optgroup>
          <optgroup
            v-for="i in provs.filter((id) => cities(id).length)"
            :key="i"
            :label="names[i]"
          >
            <option v-for="j in cities(i)" :key="j" :value="j">
              {{ names[j] }}
            </option>
          </optgroup>
        </select>
        <button
          @click="
            revision++;
            trend = false;
          "
        >
          复位视图</button
        ><button
          :disabled="!group.length"
          @click="download(group, [0, 1, 2, 3, 4])"
        >
          导出对比
        </button>
      </div>
    </div>
    <div id="switches" class="flex">
      <div id="tabs" class="segment">
        <button :class="{ active: !trend }" @click="trend = false">
          地图对比</button
        ><button :class="{ active: trend }" @click="trend = true">
          五年趋势
        </button>
      </div>
      <div class="controls">
        <select v-model="y" id="compareYear" aria-label="对比年份">
          <option v-for="(year, j) in years" :value="j" :key="year">
            {{ year }}
          </option></select
        ><Metric id="compareMetric" />
      </div>
    </div>
    <div id="tags" class="controls">
      <button v-for="(i, t) in group" :key="i" @click="group.splice(t, 1)">
        <i class="dot" :style="{ background: tones[t] }"></i
        >{{ names[i] }}　×</button
      >{{ k ? "人均 GDP" : "GDP 总量" }} · {{ unit }}　最多 5 个地区
    </div>
    <p v-if="!group.length">请选择要对比的地区</p>
    <Trend v-else-if="trend" /><template v-else>
      <div id="panels" :key="revision" :data-count="group.length">
        <div class="panel" v-for="(i, t) in group" :key="i">
          <div class="flex">
            <h2>
              <i class="dot" :style="{ background: tones[t] }"></i
              >{{ names[i] }}
            </h2>
            <button @click="detail(i)">详情</button>
          </div>
          <div class="stat">{{ fmt(val(i)) }}{{ mark(i) }} {{ unit }}</div>
          <small>{{
            k
              ? "人均相对全国 " + delta(db[i][y][1])
              : "人均 " + fmt(db[i][y][1]) + star(i) + " 元"
          }}</small>
          <MapView :id="i.slice(0, 2)" :focus="i" small @select="detail" />
          <div class="caption">{{ weights(i) }}</div>
        </div>
      </div>
      <Legend small
    /></template>
    <div id="table" v-if="group.length">
      <table>
        <thead>
          <tr>
            <th>地区</th>
            <th v-for="year in years" :key="year">{{ year }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(i, t) in group" :key="i">
            <td :style="{ color: tones[t] }">{{ names[i] }}</td>
            <td
              v-for="(year, j) in years"
              :key="year"
              :class="{ chosen: y === j }"
            >
              {{ fmt(val(i, j)) }}{{ mark(i, j) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
