<script setup lang="ts">
import { ref, computed, watch } from "vue";
import MapView from "./MapView.vue";
import Metric from "./Metric.vue";
import RegionPicker from "./RegionPicker.vue";
import {
  names,
  fmt,
  go,
  jump,
  years,
  y,
  k,
  p,
  area,
  sub,
  current,
  db,
  star,
} from "../model";
import { balance, change, pct, provinces, urban } from "../stats";
const props = defineProps<{ balanceMode: boolean }>();
const focus = ref(provinces.includes(p.value) ? p.value : "44");
const start = ref(0);
watch(y, () => {
  if (start.value >= y.value) start.value = 0;
});
const bal = computed(() =>
  provinces
    .map((i) => balance(i, y.value))
    .sort((a, b) => (a.cv ?? 999) - (b.cv ?? 999)),
);
const picked = computed(() => bal.value.find((r) => r.id === focus.value)!);
const colours = computed(() =>
  props.balanceMode
    ? ["#167565", "#65b4a2", "#b6dbcd", "#f0bf88", "#cf7860"]
    : ["#cf6a57", "#c6e6dc", "#82c6b1", "#399e8b", "#086556"],
);
const growth = computed(() =>
  current.value
    .map((id) => ({
      id,
      v: change(id, y.value, k.value, start.value),
      estimated: k.value && (star(id, start.value) || star(id)) ? "*" : "",
    }))
    .sort((a, b) => (b.v ?? -Infinity) - (a.v ?? -Infinity)),
);
const pretty = (v: number | null, s = "%") =>
  v == null ? "—" : v.toFixed(1) + s;
const overlay = computed(() => {
  const result: Record<
    string,
    { value: number | null; color: string; text: string; tip: string }
  > = {};
  function put(id: string, v: number | null, text: string, tip: string) {
    const limits = props.balanceMode ? [20, 30, 40, 50] : [0, 10, 20, 30];
    result[id] = {
      value: v,
      text,
      tip,
      color:
        v == null
          ? "#d7dfe4"
          : colours.value[limits.filter((t) => v >= t).length],
    };
  }
  if (props.balanceMode)
    for (const r of bal.value)
      put(
        r.id,
        r.cv,
        pretty(r.cv),
        "变异系数 " +
          pretty(r.cv) +
          "\n有数据 " +
          r.count +
          " / " +
          r.total +
          " 地\n高于全国 " +
          r.above +
          " 地",
      );
  else
    for (const { id, v, estimated } of growth.value)
      put(
        id,
        v,
        pct(v) + estimated,
        [start.value, y.value]
          .map(
            (t) =>
              years[t] +
              " 年  " +
              fmt(db[id][t][k.value]) +
              (k.value ? star(id, t) + " 元" : " 亿元"),
          )
          .join("\n") +
          "\n名义增幅 " +
          pct(v) +
          estimated,
      );
  return result;
});
function select(i: string) {
  if (props.balanceMode) {
    if (provinces.includes(i)) focus.value = i;
  } else go(i);
}
</script>
<template>
  <section>
    <div v-if="!balanceMode" class="flex">
      <div class="controls">
        <RegionPicker mode="province" /><button v-if="p" @click="go('')">
          返回全国</button
        ><Metric />
      </div>
      <div class="controls">
        <label
          >基期
          <select v-model="start">
            <option
              v-for="(year, j) in years.slice(0, Math.max(1, y))"
              :key="year"
              :value="j"
            >
              {{ year }}
            </option>
          </select></label
        >
        → {{ years[y] }} 年
      </div>
    </div>
    <template v-else>
      <div class="flex">
        <h2>{{ names[focus] }} · 城市间人均 GDP 差异</h2>
        <button
          @click="
            go(focus);
            jump('atlas');
          "
        >
          查看省内城市 →
        </button>
      </div>
      <div class="kpis">
        <div>
          变异系数<b>{{ pretty(picked.cv) }}</b>
        </div>
        <div>
          最高 / 最低<b>{{ pretty(picked.ratio, " 倍") }}</b>
        </div>
        <div>
          高于全国人均<b>{{ picked.above }} / {{ picked.count }} 地</b>
        </div>
        <div>
          前两地 GDP 占比<b>{{ pretty(picked.top) }}</b>
        </div>
      </div>
    </template>
    <p class="note">
      {{
        balanceMode
          ? "点击省份查看详情。颜色越绿，已收录地区的人均 GDP 差异越小。灰色为不适用或数据不足。"
          : "按现价计算两端累计变化，未剔除通胀及口径修订。点击省份下钻，灰色表示缺少端点数据。"
      }}
    </p>
    <MapView
      :id="balanceMode || !sub ? '10' : p"
      :focus="balanceMode ? focus : area"
      :overlay="overlay"
      @select="select"
    />
    <div id="legend">
      <b>{{ balanceMode ? "变异系数" : "累计名义增幅" }}</b
      ><span
        v-for="(v, t) in balanceMode
          ? ['<20%', '20–30%', '30–40%', '40–50%', '≥50%']
          : ['负增长', '0–10%', '10–20%', '20–30%', '≥30%']"
        :key="v"
        ><i :style="{ background: colours[t] }"></i>{{ v }}</span
      >
    </div>
    <div v-if="balanceMode">
      <p class="note">
        变异系数 = 地级地区人均 GDP 的总体标准差 ÷
        算术平均值，各地等权。中位数、倍数和达标数只计有值地区，覆盖不足时谨慎比较。省会和前两地占比按
        GDP 总量计算。直辖市不参与。
      </p>
      <div class="panel-scroll">
        <table>
          <thead>
            <tr>
              <th>地区</th>
              <th>变异系数</th>
              <th>覆盖</th>
              <th>含估算</th>
              <th>超全国</th>
              <th>人均中位数（元）</th>
              <th>最高 / 最低</th>
              <th>省会或首府占比</th>
              <th>前两地占比</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="r in bal"
              :key="r.id"
              :class="{ chosen: r.id === focus }"
              @click="select(r.id)"
            >
              <td>
                <button class="link">{{ names[r.id] }}</button>
              </td>
              <td>{{ pretty(r.cv) }}</td>
              <td>{{ r.count }} / {{ r.total }}</td>
              <td>{{ r.estimated }}</td>
              <td>{{ r.above }}</td>
              <td>{{ r.mid }}</td>
              <td>{{ pretty(r.ratio, " 倍") }}</td>
              <td>{{ pretty(r.capital) }}</td>
              <td>{{ pretty(r.top) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div v-else class="panel-scroll">
      <table>
        <thead>
          <tr>
            <th>地区</th>
            <th>{{ years[start] }} 年</th>
            <th>{{ years[y] }} 年</th>
            <th>累计增幅</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="r in growth"
            :key="r.id"
            :class="{ chosen: r.id === area }"
          >
            <td>
              <button class="link" @click="select(r.id)">
                {{ names[r.id] }}
              </button>
              <button
                v-if="urban.includes(r.id)"
                class="link"
                @click="
                  go(r.id);
                  jump('report');
                "
              >
                体检 ↗
              </button>
            </td>
            <td v-for="j in [start, y]">
              {{ fmt(db[r.id][j][k]) }}{{ k ? star(r.id, j) + " 元" : " 亿元" }}
            </td>
            <td>{{ pct(r.v) }}{{ r.estimated }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
