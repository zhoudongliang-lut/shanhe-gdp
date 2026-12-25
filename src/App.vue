<script setup lang="ts">
import Clock from "./components/Clock.vue";
import { watch, defineAsyncComponent } from "vue";
import { urban, city } from "./stats";
import { ref, computed, onMounted } from "vue";
import RegionPicker from "./components/RegionPicker.vue";
import MapView from "./components/MapView.vue";
import Compare from "./components/Compare.vue";
import Legend from "./components/Legend.vue";
import Metric from "./components/Metric.vue";
import {
  p,
  c,
  area,
  years,
  y,
  k,
  group,
  provs,
  sub,
  current,
  labels,
  db,
  names,
  refs,
  fmt,
  mark,
  star,
  base,
  unit,
  shade,
  go,
  add,
  jump,
  section,
  download,
  val,
  delta,
} from "./model";
const AnalysisMap = defineAsyncComponent(
  () => import("./components/AnalysisMap.vue"),
);
const Race = defineAsyncComponent(() => import("./components/Race.vue"));
const Matrix = defineAsyncComponent(() => import("./components/Matrix.vue"));
const Report = defineAsyncComponent(() => import("./components/Report.vue"));
const pages = {
  atlas: "经济地图",
  compare: "地区对比",
  growth: "增长地图",
  race: "动态排行",
  balance: "省内均衡度",
  matrix: "城市四象限",
  report: "城市体检",
};
const home = computed(() => ["atlas", "compare"].includes(section.value));
watch(
  [section, area],
  () => {
    if (
      (section.value === "matrix" || section.value === "report") &&
      !urban.includes(area.value)
    )
      go(city.value);
  },
  { immediate: true },
);
const about = ref<HTMLDialogElement>(),
  asc = ref(false);
const row = computed(() => db[area.value][y.value]);
const ranked = computed(() =>
  [...current.value].sort((i, j) => (val(j) ?? -1) - (val(i) ?? -1)),
);
const known = computed(() => ranked.value.filter((i) => val(i) != null));
const sources = computed(() =>
  area.value.length === 6
    ? (row.value.slice(3).filter(Boolean) as string[])
    : p.value
      ? [refs[y.value]]
      : [],
);
onMounted(() => {
  if (section.value === "compare") jump("compare");
});
</script>
<template>
  <header>
    <div class="wrap flex">
      <b class="brand"
        ><svg viewBox="0 0 40 40" width="37">
          <rect width="40" height="40" rx="11" fill="#0a6759" />
          <path
            d="M6 28L16 12 20 18 24 10 35 28H6M13 28l6-9 6 9m-4 0 6-9"
            fill="none"
            stroke="#fff"
            stroke-width="2.3"
            stroke-linejoin="round"
          /></svg
        >山河数览</b
      >
      <nav>
        <a
          v-for="(label, id) in pages"
          :key="id"
          :href="'#section=' + id"
          :class="{ chosen: section === id }"
          @click.prevent="jump(id)"
          >{{ label }}</a
        >
      </nav>
      <button @click="about?.showModal()">数据说明</button>
    </div>
  </header>
  <main class="wrap" id="atlas">
    <div class="flex top">
      <h1>
        {{
          home ? names[area] + "经济地图" : pages[section as keyof typeof pages]
        }}
      </h1>
      <div id="years" class="segment">
        <button
          v-for="(year, j) in years"
          :key="year"
          :class="{ active: y === j }"
          @click="y = j"
        >
          {{ year }}
        </button>
      </div>
    </div>
    <template v-if="home">
      <div class="flex filters">
        <div class="controls">
          <RegionPicker mode="province" />
          <RegionPicker v-if="sub" :key="p" mode="city" />
          <Metric id="metrics" />
        </div>
        <div class="controls">
          <label><input v-model="labels" type="checkbox" /> 数值</label
          ><button @click="download(sub ? [p, ...current] : current, [y])">
            导出 CSV
          </button>
        </div>
      </div>
      <Clock />
      <div class="grid">
        <article>
          <div id="summary">
            <div>
              {{ names[area] }} GDP<strong
                >{{
                  row[0] && row[0] >= 10000
                    ? (row[0] / 10000).toFixed(2)
                    : fmt(row[0])
                }}
                <em>{{
                  row[0] && row[0] >= 10000 ? "万亿元" : "亿元"
                }}</em></strong
              >
            </div>
            <div>
              人均 GDP<strong
                >{{ fmt(row[1]) }}{{ star(area) }} <em>元</em></strong
              >
            </div>
            <div v-if="p">
              人均相对全国<strong>{{ delta(row[1]) }}</strong>
            </div>
            <div v-else>
              人均高于全国<strong
                >{{ provs.filter((i) => db[i][y][1]! > base).length }}
                <em>/ 31 省区市</em></strong
              >
            </div>
          </div>
          <MapView :id="sub ? p : '10'" :focus="area" @select="go" /><Legend />
        </article>
        <aside>
          <div class="flex">
            <h2>
              {{ sub ? names[p] : "全国" }}排名 <small>{{ unit }}</small>
            </h2>
            <button id="sort" @click="asc = !asc">
              {{ asc ? "升序" : "降序" }}
            </button>
          </div>
          <div id="ranking" :key="p + y + k + asc">
            <button
              v-for="i in asc
                ? [...known].reverse().concat(ranked.slice(known.length))
                : ranked"
              :key="i"
              class="rank"
              @click="go(i)"
            >
              <span>{{
                val(i) ? String(ranked.indexOf(i) + 1).padStart(2, "0") : "—"
              }}</span
              >{{ names[i]
              }}<i
                ><u
                  :style="{
                    width: (100 * (val(i) || 0)) / (val(ranked[0]) || 1) + '%',
                    background: shade(i),
                  }"
                ></u></i
              ><b>{{ fmt(val(i)) }}{{ mark(i) }}</b>
            </button>
          </div>
          <div class="muted" id="coverage">
            {{ years[y] }} 年 · {{ known.length }} /
            {{ current.length }} 个地区有数据{{
              k
                ? "，其中 " + known.filter((i) => mark(i)).length + " 个估算"
                : ""
            }}
          </div>
        </aside>
      </div>
      <div id="detail" v-if="p">
        <div class="flex">
          <div>
            <b>{{ names[area] }}</b
            >　{{
              sub ? (c ? "选中城市" : "点击地图查看城市") : "直辖市按全市统计"
            }}
            <small>{{ row[2] }}</small>
          </div>
          <div class="controls">
            <button
              v-if="urban.includes(area)"
              class="solid"
              @click="jump('report')"
            >
              城市体检</button
            ><button @click="go('')">返回全国</button
            ><button @click="about?.showModal()">查看来源</button
            ><button @click="add(area)">
              {{ group.includes(area) ? "查看对比" : "加入对比" }}
            </button>
          </div>
        </div>
      </div>
      <Compare
    /></template>
    <template v-else>
      <Clock v-if="section !== 'report'" />
      <AnalysisMap
        v-if="section === 'growth' || section === 'balance'"
        :key="section"
        :balance-mode="section === 'balance'" />
      <Race v-else-if="section === 'race'" />
      <template v-else>
        <div class="flex filters">
          <div class="controls">
            <RegionPicker mode="province" /><RegionPicker
              v-if="sub"
              mode="city"
              :key="p"
            /><small>选省默认查看省会或首府</small>
          </div>
          <button
            @click="
              go(city);
              jump(section === 'report' ? 'matrix' : 'report');
            "
          >
            {{ section === "report" ? "查看四象限" : "查看体检报告" }} →
          </button>
        </div>
        <Matrix v-if="section === 'matrix'" /><Report v-else /> </template
    ></template>
    <footer>
      山河数览　·　现价人民币　 /　* 为推算或预计值　 /　— 为未收录　
      <button @click="about?.showModal()">查看统计口径</button>　<a
        href="https://github.com/zhoudongliang-lut/shanhe-gdp"
        >GitHub</a
      >
    </footer>
  </main>
  <dialog ref="about">
    <div class="flex">
      <h2>数据与统计口径</h2>
      <button @click="about?.close()">关闭</button>
    </div>
    <div id="sources">
      <p>
        <b>{{ names[area] }} · {{ years[y] }} 年</b><br />{{
          row[2] || "全国年度统计公报口径"
        }}
        <a
          v-for="(url, j) in sources"
          :key="j"
          :href="url"
          target="_blank"
          rel="noopener"
          >资料 {{ j + 1 }}　</a
        >
      </p>
      <p>
        省级采用各年公布的现价数据，未统一追溯调整。2021–2024
        年参考江苏统计年鉴全国分地区表，2025
        年参考全国分省汇编。全国人均基准使用各年统计公报。
      </p>
      <p>
        <a
          v-for="(url, j) in refs"
          :key="j"
          :href="url"
          target="_blank"
          rel="noopener"
          >{{ years[j] }} 年　</a
        ><a
          href="https://www.stats.gov.cn/sj/zxfb/202602/t20260228_1962662.html"
          target="_blank"
          rel="noopener"
          >全国公报</a
        >
      </p>
      <p>
        地级数据来自地方统计公报、聚汇数据、鸥维数据等。*
        表示推算或预计。缺失时按 GDP（亿元）÷ 常住人口（万人）× 10,000
        估算，优先用相邻两年末均值，部分用当年末。未取得当年人口时不跨年补值。城市数据修订时间与省级不同，不宜直接加总。
      </p>
      <p>
        按固定地级边界展示。直辖市按全市统计，省直辖县级单位未单列，港澳台暂无同口径数据。地理轮廓源自
        <a href="https://datav.aliyun.com/portal/school/atlas/area_selector"
          >DataV GeoAtlas</a
        >，仅供统计展示。人均 GDP 不等于个人收入。
      </p>
    </div>
  </dialog>
</template>
