// Run: npm test. Treemap and Sankey layout maths.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sankeyLayout, squarify, type TreemapRect } from "../src/lib/dashboard/chartLayout.ts";

const near = (actual: number, expected: number, message?: string) =>
  assert.ok(Math.abs(actual - expected) < 1e-6, message ?? `expected ${expected}, got ${actual}`);
const sum = (list: number[]) => list.reduce((s, v) => s + v, 0);

/* ───────── squarify ───────── */

const overlap = (a: TreemapRect, b: TreemapRect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

const boxes: [name: string, values: number[], x: number, y: number, w: number, h: number][] = [
  ["wide box", [6, 6, 4, 3, 2, 2, 1], 0, 0, 600, 400],
  ["tall box", [6, 6, 4, 3, 2, 2, 1], 0, 0, 200, 500],
  ["box away from the origin", [5, 1, 9, 3], 40, 25, 300, 300],
  ["very uneven values", [1000, 1, 1, 0.5], 0, 0, 320, 240],
  ["equal values", [2, 2, 2, 2, 2], 0, 0, 100, 70],
];

for (const [name, values, x, y, w, h] of boxes) {
  test(`squarify fills the box exactly: ${name}`, () => {
    const rects = squarify(values, x, y, w, h);
    assert.deepEqual(rects.map((r) => r.i).sort((a, b) => a - b), values.map((_, i) => i));

    for (const r of rects) {
      near(r.w * r.h, (values[r.i] / sum(values)) * w * h, `tile ${r.i} is not proportional to its value`);
      assert.ok(r.x >= x - 1e-6 && r.y >= y - 1e-6, `tile ${r.i} starts outside the box`);
      assert.ok(r.x + r.w <= x + w + 1e-6 && r.y + r.h <= y + h + 1e-6, `tile ${r.i} ends outside the box`);
    }
    near(sum(rects.map((r) => r.w * r.h)), w * h);
    rects.forEach((a, k) => rects.slice(k + 1).forEach((b) => near(overlap(a, b), 0, `tiles ${a.i} and ${b.i} overlap`)));
  });
}

test("squarify puts the biggest tile first and keeps the original index", () => {
  assert.deepEqual(squarify([1, 5, 3], 0, 0, 90, 60).map((r) => r.i), [1, 2, 0]);
});

test("squarify keeps equal tiles square when they fit", () => {
  for (const r of squarify([1, 1, 1, 1], 0, 0, 100, 100)) {
    near(r.w, 50);
    near(r.h, 50);
  }
});

// The worked example from the squarified treemaps paper (Bruls, Huizing and van Wijk), 100 times larger.
test("squarify lays out the example from the original paper", () => {
  const tiles = squarify([6, 6, 4, 3, 2, 2, 1], 0, 0, 600, 400).map((r) => [r.x, r.y, r.w, r.h].map(Math.round));
  assert.deepEqual(tiles, [
    [0, 0, 300, 200], [0, 200, 300, 200], // left column
    [300, 0, 171, 233], [471, 0, 129, 233], // top row of what is left
    [300, 233, 120, 167], [420, 233, 120, 167], [540, 233, 60, 167],
  ]);
});

test("squarify gives a single value the whole box", () => {
  const [tile, ...rest] = squarify([7], 10, 20, 300, 200);
  assert.deepEqual(rest, []);
  assert.deepEqual([tile.i, tile.x, tile.y], [0, 10, 20]);
  near(tile.w, 300);
  near(tile.h, 200);
});

test("squarify leaves out zero and negative values", () => {
  const rects = squarify([0, 4, -3, 4], 0, 0, 100, 50);
  assert.deepEqual(rects.map((r) => r.i).sort(), [1, 3]);
  near(sum(rects.map((r) => r.w * r.h)), 100 * 50);
});

test("squarify returns nothing without values or without room", () => {
  assert.deepEqual(squarify([], 0, 0, 100, 100), []);
  assert.deepEqual(squarify([0, 0], 0, 0, 100, 100), []);
  assert.deepEqual(squarify([1, 2], 0, 0, 0, 100), []);
  assert.deepEqual(squarify([1, 2], 0, 0, 100, -5), []);
});

/* ───────── sankeyLayout ───────── */

const ids = (...list: string[]) => list.map((id) => ({ id }));
const WIDTH = 500, HEIGHT = 300;

// a ─┬─ c ─┬─ d
// b ─┘     └─ e      and b also flows straight to e
const nodes = ids("a", "b", "c", "d", "e");
const links = [
  { source: "a", target: "c", value: 30 },
  { source: "b", target: "c", value: 10 },
  { source: "c", target: "d", value: 25 },
  { source: "c", target: "e", value: 15 },
  { source: "b", target: "e", value: 5 },
];

test("sankeyLayout puts each node in the column of its longest path", () => {
  const { depth, cols, box } = sankeyLayout(nodes, links, WIDTH, HEIGHT, 12);
  assert.deepEqual(depth, [0, 0, 1, 2, 2]); // e is 2, although b also reaches it directly
  assert.equal(cols, 3);
  assert.deepEqual(box.map((b) => b.x), [0, 0, 244, 488, 488]); // the last column ends at the right edge
});

test("sankeyLayout keeps nodes inside the plot, apart, and as tall as their flow", () => {
  const gap = 12;
  const { box, depth, val } = sankeyLayout(nodes, links, WIDTH, HEIGHT, 12, gap);
  assert.deepEqual(val, [30, 15, 40, 25, 20]); // the larger of what comes in and what goes out

  const scale = box[0].h / val[0];
  box.forEach((b, i) => {
    near(b.h, val[i] * scale, `node ${nodes[i].id} does not follow its flow`);
    assert.ok(b.x >= 0 && b.x + 12 <= WIDTH, `node ${nodes[i].id} leaves the plot sideways`);
    assert.ok(b.y >= -1e-6 && b.y + b.h <= HEIGHT + 1e-6, `node ${nodes[i].id} leaves the plot`);
  });
  for (const column of [0, 2]) {
    const [first, second] = box.filter((_, i) => depth[i] === column);
    near(second.y - (first.y + first.h), gap);
  }
  // The fullest column (a, b: 45 in total) uses the whole height.
  near(box[0].h + gap + box[1].h, HEIGHT);
});

test("sankeyLayout stacks links inside their nodes without overlaps", () => {
  const { box, links: out } = sankeyLayout(nodes, links, WIDTH, HEIGHT);
  for (const [side, end] of [["s", "y0"], ["t", "y1"]] as const) {
    nodes.forEach((node, i) => {
      const bands = out.filter((l) => l[side] === i).sort((a, b) => a[end] - b[end]);
      let edge = box[i].y;
      for (const l of bands) {
        near(l[end] - l.w / 2, edge, `links of ${node.id} overlap or leave a hole`);
        edge += l.w;
      }
      assert.ok(edge <= box[i].y + box[i].h + 1e-6, `links leave node ${node.id}`);
    });
  }
});

test("sankeyLayout leaves out links it cannot draw", () => {
  const { links: out, val } = sankeyLayout(ids("a", "b"), [
    { source: "a", target: "b", value: 5 },
    { source: "a", target: "nowhere", value: 5 },
    { source: "a", target: "a", value: 5 },
    { source: "a", target: "b", value: 0 },
    { source: "a", target: "b", value: -2 },
  ], WIDTH, HEIGHT);
  assert.equal(out.length, 1);
  assert.deepEqual(val, [5, 5]);
});

test("sankeyLayout stops on a loop and keeps every node inside the plot", () => {
  const { box, depth, cols } = sankeyLayout(ids("a", "b", "c"), [
    { source: "a", target: "b", value: 5 },
    { source: "b", target: "c", value: 5 },
    { source: "c", target: "a", value: 5 },
  ], WIDTH, HEIGHT);
  assert.ok(cols <= 3);
  assert.ok(depth.every((d) => d < 3));
  for (const b of box) {
    assert.ok([b.x, b.y, b.h].every(Number.isFinite));
    assert.ok(b.x >= 0 && b.x + 12 <= WIDTH && b.y >= -1e-6 && b.y + b.h <= HEIGHT + 1e-6);
  }
});

test("sankeyLayout handles nodes without links, and no nodes", () => {
  const { box, cols, links: out } = sankeyLayout(ids("a", "b"), [], WIDTH, HEIGHT);
  assert.equal(cols, 1);
  assert.deepEqual(out, []);
  assert.ok(box.every((b) => b.x === 0 && b.h === 1)); // still visible as a thin line
  assert.deepEqual(sankeyLayout([], [], WIDTH, HEIGHT).box, []);
});
