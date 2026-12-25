<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount } from "vue";
import { db, years, y, provs, k, fmt, names, go, jump, star } from "../model";
import { urban, fixed, change, pct } from "../stats";
import Metric from "./Metric.vue";
const level = ref(0),
  mode = ref(0),
  canvas = ref<HTMLCanvasElement>(),
  recording = ref(false),
  message = ref("");
const modes = ["数值", "累计增幅", "名次上升", "名次下降"];
const pool = computed(() => fixed(level.value ? provs : urban, k.value));
const frames = computed(() => {
  const m = k.value;
  const order = years.map((_, j) =>
    [...pool.value].sort((a, b) => db[b][j][m]! - db[a][j][m]!),
  );
  const ranks = order.map((ids, j) =>
    Object.fromEntries(
      ids.map((id) => [
        id,
        1 + ids.findIndex((i) => db[i][j][m] === db[id][j][m]),
      ]),
    ),
  );
  return order.map((ids, j) =>
    ids
      .map((id) => {
        const shift = ranks[0][id] - ranks[j][id];
        const n = [db[id][j][m]!, change(id, j, m)!, shift, -shift][mode.value];
        return {
          id,
          n,
          pos: ranks[j][id],
          shift,
          text:
            (mode.value === 0
              ? fmt(n)
              : mode.value === 1
                ? pct(n)
                : n + " 位") +
            (m && (star(id, j) || (mode.value && star(id, 0))) ? "*" : ""),
        };
      })
      .filter((r) => mode.value < 2 || r.n > 0)
      .sort((a, b) => b.n - a.n),
  );
});
type Frame = (typeof frames.value)[number];
function draw(
  target: HTMLCanvasElement,
  from: Frame,
  to: Frame,
  j: number,
  t: number,
  title: string,
) {
  const ctx = target.getContext("2d")!;
  const write = (
    v: string,
    x: number,
    yy: number,
    size: number,
    color = "#143b40",
    align: CanvasTextAlign = "left",
  ) => {
    ctx.font = "600 " + size + "px system-ui,sans-serif";
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(v, x, yy);
  };
  ctx.fillStyle = "#f6faf9";
  ctx.fillRect(0, 0, 1080, 840);
  write(title, 32, 60, 33);
  write(String(years[j]), 1040, 64, 56, "#0d7968", "right");
  const a = from.slice(0, 12),
    b = to.slice(0, 12);
  const max = Math.max(...[...a, ...b].map((x) => Math.abs(x.n)), 1);
  if (!b.length)
    write(
      j ? "没有符合条件的地区" : "基准年 · 从 2022 年开始统计名次变化",
      540,
      410,
      32,
      "#6a8187",
      "center",
    );
  for (const id of new Set([...b, ...a].map((r) => r.id))) {
    const x = a.findIndex((r) => r.id === id),
      z = b.findIndex((r) => r.id === id);
    const r = b[z] ?? a[x];
    ctx.globalAlpha = x < 0 ? t : z < 0 ? 1 - t : 1;
    const pos = (x < 0 ? 12 : x) * (1 - t) + (z < 0 ? 12 : z) * t;
    const yy = 124 + pos * 56;
    if (yy > 770) continue;
    write(String((z < 0 ? x : z) + 1).padStart(2, "0"), 30, yy, 23, "#718785");
    write(names[id], 87, yy, names[id].length > 5 ? 19 : 26);
    const v = (a[x]?.n ?? 0) * (1 - t) + (b[z]?.n ?? 0) * t;
    ctx.fillStyle =
      v < 0
        ? "#ca655b"
        : ["#13786a", "#4583a3", "#388e82", "#4773a8"][
            Number(id.slice(0, 2)) % 4
          ];
    ctx.beginPath();
    ctx.roundRect(248, yy - 25, Math.max(2, (Math.abs(v) / max) * 575), 29, 6);
    ctx.fill();
    write(r.text, 1040, yy, 26, "#17424a", "right");
  }
  ctx.globalAlpha = 1;
  write(
    "山河数览    /    五年可比样本 " +
      toCount.value +
      " 个    ·    * 含估算    ·    现价口径",
    32,
    815,
    22,
    "#5d737c",
  );
}
const toCount = computed(() => pool.value.length);
const title = computed(
  () =>
    (level.value ? "省级" : "城市") +
    " · " +
    (k.value ? "人均 GDP" : "GDP 总量") +
    " · " +
    (mode.value
      ? modes[mode.value] + "（较 2021 年）"
      : k.value
        ? "元"
        : "亿元"),
);
let prev: Frame = [],
  raf = 0;
watch(
  [canvas, frames, y],
  () => {
    if (!canvas.value) return;
    cancelAnimationFrame(raf);
    const next = frames.value[y.value],
      last = prev.length ? prev : next;
    prev = next;
    const start = performance.now();
    function render(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / 670));
      if (canvas.value)
        draw(canvas.value, last, next, y.value, 1 - (1 - t) ** 3, title.value);
      if (t < 1) raf = requestAnimationFrame(render);
    }
    raf = requestAnimationFrame(render);
  },
  { flush: "post" },
);
let recorder: MediaRecorder | undefined,
  videoFrame = 0;
function finish() {
  cancelAnimationFrame(videoFrame);
  if (recorder?.state === "recording") recorder.stop();
}
onBeforeUnmount(() => {
  cancelAnimationFrame(raf);
  finish();
});
function record() {
  if (recording.value) return finish();
  message.value = "";
  const out = document.createElement("canvas");
  out.width = 1080;
  out.height = 840;
  if (!window.MediaRecorder || !out.captureStream) {
    message.value = "当前浏览器不支持视频导出，请使用新版 Chrome。";
    return;
  }
  const data = frames.value,
    heading = title.value,
    stream = out.captureStream(30),
    chunks: Blob[] = [];
  try {
    const type = ["video/webm;codecs=vp8", "video/webm", "video/mp4"].find(
      (t) => MediaRecorder.isTypeSupported(t),
    );
    const rec = (recorder = new MediaRecorder(stream, { mimeType: type }));
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      recording.value = false;
      if (!chunks.length) {
        message.value = "视频未生成，请检查浏览器支持。";
        return;
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
      link.download =
        heading + (rec.mimeType.includes("mp4") ? ".mp4" : ".webm");
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    };
    rec.start();
    recording.value = true;
    const start = performance.now();
    function tick(now: number) {
      const time = (now - start) / 1800,
        j = Math.min(4, Math.floor(time));
      draw(
        out,
        data[Math.max(0, j - 1)],
        data[j],
        j,
        Math.min(1, (time - j) * 2.2),
        heading,
      );
      if (time < 5) videoFrame = requestAnimationFrame(tick);
      else finish();
    }
    videoFrame = requestAnimationFrame(tick);
  } catch {
    stream.getTracks().forEach((t) => t.stop());
    message.value = "浏览器无法录制此格式。";
  }
}
</script>
<template>
  <section>
    <div class="flex">
      <div class="controls" :inert="recording">
        <div class="segment">
          <button
            v-for="(l, j) in ['城市', '省级']"
            :key="l"
            :class="{ active: j === level }"
            @click="level = j"
          >
            {{ l }}
          </button>
        </div>
        <Metric />
        <select v-model="mode" aria-label="排行指标">
          <option v-for="(l, j) in modes" :key="l" :value="j">{{ l }}</option>
        </select>
      </div>
      <button @click="record">
        {{ recording ? "结束并保存" : "导出五年视频" }}
      </button>
    </div>
    <p class="note">
      {{
        message ||
        (recording
          ? "正在生成约 9 秒的视频，请保持本页可见。"
          : "固定五年均有该指标的样本，城市包括地级地区和 4 个直辖市。增幅和名次变化以 2021 年为基期，动画过渡仅为示意。")
      }}
    </p>
    <canvas
      ref="canvas"
      width="1080"
      height="840"
      style="
        width: 100%;
        max-width: 900px;
        display: block;
        margin: 0 auto 20px;
        border-radius: 14px;
      "
    ></canvas>
    <div class="panel-scroll">
      <table>
        <thead>
          <tr>
            <th>地区</th>
            <th>{{ years[y] }} 年数值排名</th>
            <th>{{ modes[mode] }}</th>
            <th>较基期名次</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in frames[y]" :key="r.id">
            <td>
              <button
                class="link"
                @click="
                  go(r.id);
                  jump(level ? 'atlas' : 'report');
                "
              >
                {{ names[r.id] }}
              </button>
            </td>
            <td>{{ r.pos }}</td>
            <td>{{ r.text }}</td>
            <td>
              {{
                r.shift > 0
                  ? "↑ " + r.shift
                  : r.shift < 0
                    ? "↓ " + -r.shift
                    : "持平"
              }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
