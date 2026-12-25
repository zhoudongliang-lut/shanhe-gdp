<script setup lang="ts">
import { ref, computed, watchEffect } from "vue";
import {
  db,
  y,
  years,
  names,
  fmt,
  go,
  delta,
  star,
  cities,
  refs,
  base,
} from "../model";
import {
  urban,
  city,
  rank,
  peers,
  pc,
  gdp,
  fixed,
  pct,
  change,
} from "../stats";
const canvas = ref<HTMLCanvasElement>();
const similar = computed(() => peers(city.value, y.value));
const sources = computed(() =>
  city.value.length === 2
    ? [refs[y.value]]
    : (db[city.value][y.value].slice(3).filter(Boolean) as string[]),
);
const report = computed(() => {
  const id = city.value,
    j = y.value;
  return ([0, 1] as const).map((m) => {
    const cohort = fixed(urban, m);
    const known = urban.filter((i) => db[i][j][m]),
      local = cities(id.slice(0, 2)).filter((i) => db[i][j][m]);
    const place = rank(known, id, j, m),
      within = rank(local, id, j, m);
    const v = db[id][j][m];
    const beat = v
      ? (known.filter((i) => db[i][j][m]! < v).length / (known.length - 1)) *
        100
      : null;
    return {
      name: m ? "人均 GDP · 元" : "GDP 总量 · 亿元",
      amount: fmt(v) + (m ? star(id) : ""),
      position: place ? place + " / " + known.length : "—",
      within: within && local.length ? within + " / " + local.length : "—",
      beat: beat == null ? "—" : beat.toFixed(1) + "%",
      count: cohort.length,
      values: years.map((_, t) => db[id][t][m]),
      ranks: years.map((_, t) =>
        cohort.includes(id) ? rank(cohort, id, t, m) : null,
      ),
      increase:
        pct(change(id, 4, m)) +
        (m && change(id, 4, m) != null && (star(id, 0) || star(id, 4))
          ? "*"
          : ""),
    };
  });
});
watchEffect(() => {
  const ctx = canvas.value?.getContext("2d");
  if (!ctx) return;
  const id = city.value,
    j = y.value;
  const ink = "#143942",
    green = "#0b725e",
    light = "#536d76";
  function box(x: number, t: number, w: number, h: number, bg: string, r = 22) {
    ctx!.fillStyle = bg;
    ctx!.beginPath();
    ctx!.roundRect(x, t, w, h, r);
    ctx!.fill();
  }
  function text(
    str: string,
    x: number,
    t: number,
    size = 26,
    color = ink,
    weight = 500,
    max = 960,
  ) {
    ctx!.fillStyle = color;
    ctx!.font = weight + " " + size + 'px system-ui,"PingFang SC",sans-serif';
    ctx!.fillText(str, x, t, max);
  }
  box(0, 0, 1080, 1440, "#edf4f3", 0);
  box(0, 0, 1080, 260, "#0a504b", 0);
  text("山 河 数 览     /     城市经济体检", 54, 68, 28, "#d1f2e7", 600);
  text(names[id], 50, 163, 74, "white", 750, 680);
  text(years[j] + " 年", 815, 155, 45, "#b9eddc", 700);
  for (const [m, r] of report.value.entries()) {
    const x = 40 + m * 510,
      color = m ? "#345d9c" : green;
    box(x, 206, 490, 340, "white");
    text(r.name, x + 28, 258, 29, light);
    text(r.amount, x + 26, 331, 55, color, 750, 435);
    [
      ["全国样本排名", r.position],
      ["省内排名", r.within],
      ["超过其他地区", r.beat],
    ].forEach(([label, num], i) => {
      text(label, x + 28, 389 + i * 55, 26, light);
      text(num, x + 260, 389 + i * 55, 30, ink, 650);
    });
  }
  text(
    "相对全国人均 " +
      delta(pc(id, j)) +
      "     /     全国基准 " +
      fmt(base.value) +
      " 元",
    56,
    604,
    30,
    green,
    650,
  );
  box(40, 642, 1000, 466, "white");
  text("五年走势", 68, 700, 35, ink, 700);
  text("2021 – 2025 年累计名义变化", 588, 697, 26, light);
  report.value.forEach((r, m) => {
    const top = 755 + 154 * m,
      color = m ? "#345d9c" : green;
    text(r.name + "    " + r.increase, 70, top, 26, color, 700);
    const max = Math.max(...r.values.map((n) => n || 0), 1);
    r.values.forEach((v, t) => {
      const x = 68 + t * 193;
      text(fmt(v) + (m ? star(id, t) : ""), x, top + 47, 25, color, 600, 180);
      box(x, top + 60, 155, 10, "#eaf0f1", 5);
      if (v) box(x, top + 60, (155 * v) / max, 10, color, 5);
      text("可比排名 " + (r.ranks[t] ?? "—"), x, top + 105, 21, light);
    });
  });
  years.forEach((v, t) =>
    text(String(v), 68 + t * 193, 1067, 26, t === j ? green : ink, 700),
  );
  text("经济相似城市", 54, 1170, 32, ink, 700);
  text(
    similar.value.map((i) => names[i]).join("   /   ") || "当年指标不全",
    300,
    1170,
    30,
    green,
    650,
    730,
  );
  text(
    "当年排名按有值地区统计，覆盖地级地区和 4 个直辖市。",
    54,
    1240,
    23,
    light,
  );
  text(
    "五年可比样本    总量 " +
      report.value[0].count +
      " 地    人均 " +
      report.value[1].count +
      " 地    ·    * 估算或预计    — 未收录或不适用",
    54,
    1280,
    22,
    light,
  );
  text(
    "资料来自统计公报和公开汇编    /    现价人民币    /    人均 GDP 不代表个人收入",
    54,
    1320,
    22,
    light,
  );
  text(
    "山河数览    ·    zhoudongliang-lut.github.io/shanhe-gdp",
    54,
    1390,
    25,
    green,
    650,
  );
});
function save() {
  const a = document.createElement("a");
  a.download = names[city.value] + "_" + years[y.value] + "_城市体检.png";
  a.href = canvas.value!.toDataURL("image/png");
  a.click();
}
</script>
<template>
  <div class="report">
    <canvas
      ref="canvas"
      width="1080"
      height="1440"
      :aria-label="names[city] + '城市经济体检报告'"
    ></canvas>
    <section>
      <div class="flex">
        <h2>{{ names[city] }} · {{ years[y] }} 年</h2>
        <button class="solid" @click="save">下载 3:4 高清 PNG</button>
      </div>
      <div class="kpis">
        <div v-for="r in report" :key="r.name">
          {{ r.name }}<b>{{ r.amount }}</b
          >全国样本 {{ r.position }}
        </div>
      </div>
      <h2>经济相似城市</h2>
      <p class="note">
        按 GDP 总量和人均 GDP
        相对当前城市的两项差幅中较大的一项，从小到大选取。点击城市切换报告。
      </p>
      <div class="panel-scroll" v-if="similar.length">
        <table>
          <thead>
            <tr>
              <th>城市</th>
              <th>总量（亿元）</th>
              <th>人均（元）</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="id in similar" :key="id">
              <td>
                <button class="link" @click="go(id)">{{ names[id] }}</button>
              </td>
              <td>{{ fmt(gdp(id, y)) }}</td>
              <td>{{ fmt(pc(id, y)) }}{{ star(id) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else>缺少当年指标，无法匹配。</p>
      <h2 style="margin-top: 22px">数据说明</h2>
      <p class="note">
        全国样本排名基于当年有数据的地级地区和直辖市。五年可比排名只纳入该指标五年均有值的地区。并列同名次，超过比例按严格低于当前值的其他地区计算。直辖市不计算省内排名。增长采用
        2021 和 2025 年现价值。
      </p>
      <p class="note">
        {{ db[city][y][2] }}　<a
          v-for="(u, t) in sources"
          :key="t"
          :href="u"
          target="_blank"
          rel="noopener"
          >资料 {{ t + 1 }} ↗　</a
        >
      </p>
    </section>
  </div>
</template>
<style scoped>
.report {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  align-items: start;
  gap: 20px;
}
.report canvas {
  width: 100%;
  border-radius: 16px;
  border: 1px solid #cddfdd;
}
.report section {
  margin: 0;
  min-width: 0;
}
.kpis {
  grid-template-columns: 1fr 1fr;
}
@media (max-width: 900px) {
  .report {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
