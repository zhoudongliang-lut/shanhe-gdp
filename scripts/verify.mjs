import { parse } from "csv-parse/sync";
import fs from "node:fs";
import assert from "node:assert/strict";
const db = {},
  maps = {};
for (const f of fs.readdirSync("public/geo"))
  maps[f.slice(0, 2)] = JSON.parse(fs.readFileSync("public/geo/" + f));
const { names } = JSON.parse(fs.readFileSync("src/meta.json"));
for (const [i, name, year, g, h, n, u, v] of parse(
  fs.readFileSync("data/data.csv"),
  { bom: true, from_line: 2 },
)) {
  assert(i === "00" || names[i] === name, i + " " + name);
  assert(year >= 2021 && year <= 2025);
  const rows = (db[i] ??= []);
  assert(!rows[year - 2021]);
  for (const url of [u, v]) assert(!url || /^https?:\/\//.test(url), url);
  rows[year - 2021] = [g ? Number(g) : null, h ? Number(h) : null, n, u, v];
}
const ids = Object.keys(db),
  cities = ids.filter((i) => i.length === 6);
assert.equal(ids.length, 365);
assert.equal(cities.length, 333);
for (const i of ids) {
  assert.equal(db[i].length, 5);
  if (i !== "00")
    assert(names[i] && maps[i.length === 2 ? "10" : i.slice(0, 2)][i]);
  for (const [g, h] of db[i]) {
    if (i.length === 2) assert(g && h);
    assert(g == null || g > 0);
    assert(h == null || (h > 0 && g > 0));
  }
}
for (let j = 0; j < 5; j++)
  console.log(
    2021 + j,
    ...[0, 1].map((k) => cities.filter((i) => db[i][j][k]).length),
  );
fs.writeFileSync("src/snapshot.json", JSON.stringify(db));
