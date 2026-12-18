import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { clean, stats } from "./metrics.mjs";

test("weight error rates by traffic", () => {
  assert.equal(
    stats([
      { requests: 10, errors: 1 },
      { requests: 990, errors: 0 },
    ]).rate,
    0.1,
  );
  assert.equal(stats([]).rate, null);
});
test("retain partial measurements and deduplicate exact records", () => {
  const row = { requests: 20, errors: 1, p95_ms: null, cost_usd: -1 };
  assert.deepEqual(clean([row, { ...row }]), [row]);
});
test("snapshot has one unresolved gap and no duplicate service days", () => {
  const rows = clean(
    JSON.parse(readFileSync(new URL("usage.json", import.meta.url))),
  );
  assert.equal(rows.length, 239);
  assert.equal(new Set(rows.map((r) => r.date + r.service)).size, 239);
  assert.equal(new Set(rows.map((r) => r.service)).size, 8);
  assert.equal(rows.filter((r) => r.service === "web-gateway").length, 29);
  assert.equal(stats(rows).requests, 44229319);
});

test("October totals and search alert match the reviewed snapshot", () => {
  const rows = clean(JSON.parse(readFileSync(new URL("usage.json", import.meta.url))));
  assert.equal(stats(rows).errors, 167518);
  const search = rows.filter(r => r.service === "search");
  const week = start => stats(search.filter(r => {
    const day = Number(r.date.slice(-2));
    return day >= start && day < start + 7;
  })).rate.toFixed(2);
  assert.equal(week(17), "0.84");
  assert.equal(week(24), "2.70");
});
