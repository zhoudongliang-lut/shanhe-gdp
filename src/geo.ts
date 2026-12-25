import { echarts } from "./charts";
type Point = number[];
type Geometry = Record<string, [Point, Point[][][]]>;
const maps: Record<string, Geometry> = {},
  inflight = new Map<string, Promise<void>>(),
  registered = new Set<string>();
export const centers: Record<string, Record<string, Point>> = {},
  ratios: Record<string, number> = {};
export const isMunicipality = (id: string) =>
  ["11", "12", "31", "50"].includes(id);
const chartKey = (id: string) => "region-" + id;
export async function prepare(id: string) {
  const key = isMunicipality(id) ? "10" : id;
  if (!inflight.has(key))
    inflight.set(
      key,
      fetch(import.meta.env.BASE_URL + "geo/" + key + ".json")
        .then(async (res) => {
          if (!res.ok) throw Error(String(res.status));
          maps[key] = await res.json();
        })
        .catch((err) => {
          inflight.delete(key);
          throw err;
        }),
    );
  await inflight.get(key);
  register(id);
}
function register(id: string) {
  if (registered.has(id)) return;
  const national = id === "10";
  const geo = isMunicipality(id) ? { [id]: maps["10"][id] } : maps[id];
  const rad = Math.PI / 180;
  const ratio = Math.cos(Object.values(geo)[0][0][1] * rad);
  function project([lon, lat]: Point) {
    if (!national) return [lon * ratio, lat];
    const m = (Math.sin(25 * rad) + Math.sin(47 * rad)) / 2;
    const C = Math.cos(25 * rad) ** 2 + 2 * m * Math.sin(25 * rad);
    const r = Math.sqrt(C - 2 * m * Math.sin(lat * rad)) / m;
    return [
      r * Math.sin(m * (lon - 105) * rad),
      -r * Math.cos(m * (lon - 105) * rad),
    ];
  }
  const anchors: Record<string, Point> = {
    "11": [116.4, 40.8],
    "12": [119.5, 39.5],
    "13": [115.6, 38.1],
    "37": [119.4, 36.1],
    "14": [111.8, 37.5],
    "61": [108.7, 35.2],
    "62": [99.6, 39.4],
    "31": [123, 31.3],
    "32": [120.4, 33.2],
    "34": [116.4, 31.9],
    "44": [113.4, 23.9],
    "81": [116.7, 21.6],
    "82": [112.2, 21.3],
    "50": [107.8, 29.9],
    "64": [106.2, 37.7],
    "15": [112, 42.4],
  };
  const features = [];
  centers[id] = {};
  for (const [code, [center, polygons]] of Object.entries(geo)) {
    const coords = polygons
      .filter(
        (poly) =>
          !(national || id === "46") || poly[0].some((pt) => pt[1] >= 17),
      )
      .map((poly) => poly.map((r) => r.map(project)));
    if (!coords.length) continue;
    const cp = center.length
      ? project((national && anchors[code]) || center)
      : undefined;
    if (cp) centers[id][code] = cp;
    features.push({
      type: "Feature",
      properties: { name: code, cp },
      geometry: { type: "MultiPolygon", coordinates: coords },
    });
  }
  let left = Infinity,
    bottom = Infinity,
    right = -Infinity,
    top = -Infinity;
  for (const feature of features) {
    for (const [x, y] of feature.geometry.coordinates.flat(2)) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      bottom = Math.min(bottom, y);
      top = Math.max(top, y);
    }
  }
  ratios[id] = (right - left) / (top - bottom);
  echarts.registerMap(chartKey(id), {
    type: "FeatureCollection",
    features,
  } as Parameters<typeof echarts.registerMap>[1]);
  registered.add(id);
}
