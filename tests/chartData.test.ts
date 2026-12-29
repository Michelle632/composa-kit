// Run: npm test. Chart data helpers (LTTB downsampling, CSV export, linear trend fit).
import { test } from "node:test";
import assert from "node:assert/strict";
import { downsample, linearFit, toCsv } from "../src/lib/dashboard/chartData.ts";

test("downsample returns data unchanged when shorter than or equal to threshold", () => {
  const empty: { x: number; y: number }[] = [];
  assert.strictEqual(downsample(empty, "y", 10), empty);

  const short = [{ x: 0, y: 1 }, { x: 1, y: 4 }, { x: 2, y: 2 }, { x: 3, y: 5 }];
  assert.strictEqual(downsample(short, "y", 10), short);
  assert.strictEqual(downsample(short, "y", 4), short);
  // LTTB needs at least 3 buckets (start, interior, end).
  assert.strictEqual(downsample(short, "y", 2), short);
});

test("downsample keeps endpoints and selects interior points for thresholds of at least three", () => {
  const series = Array.from({ length: 500 }, (_, i) => ({
    x: i,
    y: Math.sin(i / 10) * 100 + (i === 250 ? 1000 : 0),
    tag: `p${i}`,
  }));
  for (const threshold of [3, 5, 17, 60, 200, 499, 500, 600]) {
    const out = downsample(series, "y", threshold);
    assert.ok(out.length <= threshold, `expected <= ${threshold} points, got ${out.length}`);
    assert.equal(out.length, Math.min(series.length, threshold));
    assert.strictEqual(out[0], series[0]);
    assert.strictEqual(out[out.length - 1], series[series.length - 1]);
  }
  const points = [3, 6, 2, 9, 5, 8, 3, 1, 7, 2].map((y, x) => ({ x, y }));
  assert.deepEqual(downsample(points, "y", 4).map((p) => p.x), [0, 3, 8, 9]);
});

test("toCsv writes header row, escapes commas, quotes and line breaks, and handles empty data", () => {
  assert.equal(toCsv([]), "");

  assert.equal(
    toCsv([
      { month: "Jan", revenue: 1200, growth: 4.5 },
      { month: "Feb", revenue: 1550, growth: -1.2 },
    ]),
    "month,revenue,growth\nJan,1200,4.5\nFeb,1550,-1.2",
  );

  assert.equal(
    toCsv([
      { label: "North, East", note: 'Target "A"', detail: "line 1\nline 2" },
      { label: "Plain", note: 'Quote " and, comma\nplus newline', detail: "win\r\nline" },
    ]),
    [
      "label,note,detail",
      '"North, East","Target ""A""","line 1\nline 2"',
      'Plain,"Quote "" and, comma\nplus newline","win\r\nline"',
    ].join("\n"),
  );
});

test("linearFit returns exact slope, intercept and r for perfect lines", () => {
  // y = 2x + 3
  assert.deepEqual(linearFit([[0, 3], [1, 5], [2, 7], [3, 9]]), { slope: 2, intercept: 3, r: 1 });
  // y = -1.5x + 10
  assert.deepEqual(linearFit([[0, 10], [2, 7], [4, 4]]), { slope: -1.5, intercept: 10, r: -1 });
  // Least-squares fit on non-collinear points
  const fit = linearFit([[0, 1], [1, 2], [2, 2], [3, 3]]);
  assert.ok(Math.abs(fit.slope - 0.6) < 1e-12);
  assert.ok(Math.abs(fit.intercept - 1.1) < 1e-12);
  assert.ok(Math.abs(fit.r - 3 / Math.sqrt(10)) < 1e-12);
});

test("linearFit handles empty input, one point, horizontal lines and identical x values without crashing", () => {
  assert.deepEqual(linearFit([]), { slope: 0, intercept: 0, r: 0 });
  assert.deepEqual(linearFit([[5, 12]]), { slope: 0, intercept: 12, r: 0 });
  assert.deepEqual(linearFit([[1, 4], [2, 4], [3, 4]]), { slope: 0, intercept: 4, r: 0 });
  assert.deepEqual(linearFit([[4, 2], [4, 6], [4, 10]]), { slope: 0, intercept: 6, r: 0 });
});
