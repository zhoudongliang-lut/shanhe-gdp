import { computed } from "vue";
import { db, area, p, cities, provs, years, star, fmt } from "./model";
export const municipal = ["11", "12", "31", "50"];
export const urban = [...cities(""), ...municipal];
export const provinces = provs.filter((i) => !municipal.includes(i));
export const capital = (id: string) => id + "0100";
export const city = computed(() =>
  urban.includes(area.value)
    ? area.value
    : p.value
      ? capital(p.value)
      : "330100",
);
export const pc = (id: string, j: number) => db[id]?.[j]?.[1] ?? null;
export const gdp = (id: string, j: number) => db[id]?.[j]?.[0] ?? null;
export const pct = (x: number | null) =>
  x == null ? "—" : (x > 0 ? "+" : "") + x.toFixed(1) + "%";
export function change(i: string, j: number, m: 0 | 1, start = 0) {
  const a = db[i]?.[start]?.[m],
    b = db[i]?.[j]?.[m];
  return a && b ? (b / a - 1) * 100 : null;
}
export function fixed(ids: string[], m: 0 | 1) {
  return ids.filter((id) => years.every((_, j) => db[id][j][m]));
}
export function rank(ids: string[], id: string, j: number, m: 0 | 1) {
  const v = db[id][j][m];
  if (!v) return null;
  return 1 + ids.filter((i) => (db[i][j][m] ?? 0) > v).length;
}
export function median(arr: number[]) {
  const a = arr.slice().sort((a, b) => a - b);
  return (a[Math.floor(a.length / 2)] + a[Math.floor((a.length - 1) / 2)]) / 2;
}
export function balance(id: string, j: number) {
  const all = cities(id),
    known = all.filter((i) => pc(i, j)),
    values = known.map((i) => pc(i, j)!);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const totals = all
    .filter((i) => gdp(i, j))
    .sort((a, b) => gdp(b, j)! - gdp(a, j)!);
  const share = (ids: string[]) =>
    (ids.reduce((s, i) => s + gdp(i, j)!, 0) / gdp(id, j)!) * 100;
  return {
    id,
    count: known.length,
    total: all.length,
    estimated: known.filter((i) => star(i, j)).length,
    above: values.filter((x) => x > pc("00", j)!).length,
    cv:
      values.length >= 2
        ? (Math.sqrt(
            values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length,
          ) /
            mean) *
          100
        : null,
    ratio:
      values.length >= 2 ? Math.max(...values) / Math.min(...values) : null,
    mid: values.length ? fmt(median(values)) : "—",
    top: totals.length === all.length ? share(totals.slice(0, 2)) : null,
    capital: gdp(capital(id), j) ? share([capital(id)]) : null,
  };
}
export function peers(i: string, j: number) {
  const a = gdp(i, j),
    b = pc(i, j);
  if (!a || !b) return [];
  const diff = (id: string) =>
    Math.max(Math.abs(gdp(id, j)! / a - 1), Math.abs(pc(id, j)! / b - 1));
  return urban
    .filter((id) => id !== i && gdp(id, j) && pc(id, j))
    .sort((x, z) => diff(x) - diff(z))
    .slice(0, 3);
}
