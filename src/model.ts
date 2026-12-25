import { nextTick, computed, ref, watchEffect } from "vue";
import data from "./snapshot.json";
import meta from "./meta.json";
type Row = [number | null, number | null, string, string, string];
export const db = data as unknown as Record<string, Row[]>,
  names: Record<string, string> = { ...meta.names, "00": "全国" },
  refs = meta.refs;
export const years = [2021, 2022, 2023, 2024, 2025],
  provs = Object.keys(db).filter((i) => i.length === 2 && i !== "00"),
  cities = (p: string) =>
    Object.keys(db).filter((i) => i.length === 6 && i.startsWith(p));
const hash = new URLSearchParams(location.hash.slice(1));
export const y = ref(
    years.includes(Number(hash.get("year")))
      ? Number(hash.get("year")) - 2021
      : 4,
  ),
  k = ref<0 | 1>(hash.get("metric") === "gdp" ? 0 : 1),
  p = ref(""),
  c = ref(""),
  labels = ref(innerWidth > 640),
  trend = ref(hash.get("view") === "trend"),
  section = ref(
    ["compare", "growth", "race", "balance", "matrix", "report"].find(
      (v) => v === hash.get("section"),
    ) || "atlas",
  );
export const group = ref(
  [
    ...new Set(
      (hash.get("vs") ?? "44,32,33")
        .split(",")
        .filter((i) => Object.hasOwn(db, i) && i !== "00"),
    ),
  ].slice(0, 5),
);
export const area = computed(() => c.value || p.value || "00"),
  sub = computed(() => !!p.value && cities(p.value).length > 0),
  current = computed(() => (sub.value ? cities(p.value) : provs));
export function go(i: string) {
  if (i && !Object.hasOwn(db, i)) return;
  p.value = i.slice(0, 2);
  c.value = i.length === 6 ? i : "";
}
go(hash.get("p") || "");
if (p.value && cities(p.value).includes(hash.get("c") || ""))
  c.value = hash.get("c")!;
export function jump(id: string) {
  section.value = id;
  nextTick(() => {
    if (id === "compare") document.getElementById(id)?.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: "instant" });
  });
}
export function add(i: string) {
  if (!i) return;
  if (!group.value.includes(i)) {
    if (group.value.length === 5)
      return alert("最多对比 5 个地区，请先移除一个。");
    group.value.push(i);
  }
  jump("compare");
}
watchEffect(() =>
  history.replaceState(
    null,
    "",
    "#" +
      new URLSearchParams({
        year: String(years[y.value]),
        metric: k.value ? "pc" : "gdp",
        p: p.value,
        c: c.value,
        vs: group.value.join(","),
        view: trend.value ? "trend" : "maps",
        section: section.value,
      }),
  ),
);
export const tones = ["#0a7765", "#395ca4", "#c06825", "#804fa6", "#cc4665"],
  fmt = (n?: number | null) =>
    n == null ? "—" : n.toLocaleString("zh-CN", { maximumFractionDigits: 2 }),
  val = (i: string, j = y.value) => db[i]?.[j]?.[k.value] ?? null,
  unit = computed(() => (k.value ? "元" : "亿元")),
  base = computed(() => db["00"][y.value][1]!),
  star = (i: string, j = y.value) =>
    /估|推算|预计/.test(db[i]?.[j]?.[2]) ? "*" : "",
  mark = (i: string, j = y.value) => (k.value ? star(i, j) : "");
export const delta = (n: number | null) =>
  n
    ? (n > base.value ? "+" : "") +
      ((n / base.value - 1) * 100).toFixed(1) +
      "%"
    : "—";
export const palette = [
  ["#dbeaf9", "#abcee9", "#76acd9", "#4586be", "#24568e"],
  ["#c85149", "#e98776", "#f6bbab", "#9ad7bc", "#48ad88", "#0a7964"],
];
export function shade(i: string, cityScale = sub.value) {
  const a = val(i);
  if (!a) return "#d7dfe4";
  const ratio = a / (k.value ? base.value : cityScale ? 1000 : 10000);
  return palette[k.value][
    (k.value ? [0.6, 0.8, 1, 1.2, 1.6] : [1, 2, 4, 8]).filter((t) => ratio >= t)
      .length
  ];
}
export function download(ids: string[], indices: number[]) {
  const rows = [
    [
      "年份",
      "地区",
      "GDP（亿元）",
      "人均 GDP（元）",
      "口径",
      "来源",
      "补充来源",
    ],
  ];
  for (const i of ids)
    for (const j of indices) {
      const [g, h, n, u, v] = db[i][j];
      rows.push([
        String(years[j]),
        names[i],
        String(g ?? ""),
        String(h ?? ""),
        n,
        u || (i.length === 2 && i !== "00" ? refs[j] : ""),
        v,
      ]);
    }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        "\uFEFF" +
          rows
            .map((r) =>
              r.map((v) => '"' + v.replaceAll('"', '""') + '"').join(","),
            )
            .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download =
    "山河数览_" +
    (indices.length === 5
      ? "五年对比"
      : years[y.value] + "_" + names[p.value || "00"]) +
    ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}
