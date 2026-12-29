/* Layout maths for the Treemap and Sankey charts. No React here, so tests/chartLayout.test.ts can import it. */

export interface TreemapRect { x: number; y: number; w: number; h: number; i: number }
/** Squarified treemap layout: tiles close to square, biggest first (exported for tests). */
export function squarify(values: number[], x0: number, y0: number, w0: number, h0: number): TreemapRect[] {
  const total = values.reduce((s, v) => s + Math.max(0, v), 0);
  if (!total || w0 <= 0 || h0 <= 0) return [];
  const scale = (w0 * h0) / total;
  const items = values.map((v, i) => ({ a: Math.max(0, v) * scale, i })).filter((t) => t.a > 0).sort((a, b) => b.a - a.a);
  const out: TreemapRect[] = [];
  let x = x0, y = y0, w = w0, h = h0, row: typeof items = [];
  const worst = (r: typeof items, side: number) => { const s = r.reduce((t, q) => t + q.a, 0), mx = Math.max(...r.map((q) => q.a)), mn = Math.min(...r.map((q) => q.a)); return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn)); };
  const place = (r: typeof items) => {
    const s = r.reduce((t, q) => t + q.a, 0);
    if (w >= h) { const cw = s / h; let yy = y; for (const q of r) { const hh = q.a / cw; out.push({ x, y: yy, w: cw, h: hh, i: q.i }); yy += hh; } x += cw; w -= cw; }
    else { const rh = s / w; let xx = x; for (const q of r) { const ww = q.a / rh; out.push({ x: xx, y, w: ww, h: rh, i: q.i }); xx += ww; } y += rh; h -= rh; }
  };
  for (const it of items) {
    const side = Math.min(w, h);
    if (!row.length || worst([...row, it], side) <= worst(row, side)) row.push(it);
    else { place(row); row = [it]; }
  }
  if (row.length) place(row);
  return out;
}

export interface SankeyNode { id: string; label?: string; color?: string }
export interface SankeyLink { source: string; target: string; value: number }

/** Column per step (longest path from a source), nodes stacked by value, links stacked inside their nodes. Loops are cut. */
export function sankeyLayout(nodes: SankeyNode[], links: SankeyLink[], width: number, height: number, nodeWidth = 12, gap = 12) {
  const idx = new Map(nodes.map((n, i) => [n.id, i]));
  const L = links.filter((l) => idx.has(l.source) && idx.has(l.target) && l.value > 0 && l.source !== l.target);
  const depth = nodes.map(() => 0);
  for (let pass = 0; pass < nodes.length; pass++) {
    let moved = false;
    for (const l of L) { const s = idx.get(l.source)!, t = idx.get(l.target)!; if (depth[t] < depth[s] + 1 && depth[s] + 1 < nodes.length) { depth[t] = depth[s] + 1; moved = true; } }
    if (!moved) break;
  }
  const cols = Math.max(0, ...depth) + 1;
  const inV = nodes.map(() => 0), outV = nodes.map(() => 0);
  for (const l of L) { outV[idx.get(l.source)!] += l.value; inV[idx.get(l.target)!] += l.value; }
  const val = nodes.map((_, i) => Math.max(inV[i], outV[i]));
  const byCol = Array.from({ length: cols }, () => [] as number[]);
  nodes.forEach((_, i) => byCol[depth[i]].push(i));
  const used = byCol.filter((c) => c.length);
  const ky = Math.max(0, Math.min(...used.map((c) => (height - gap * (c.length - 1)) / (c.reduce((s, i) => s + val[i], 0) || 1))));
  const box = nodes.map(() => ({ x: 0, y: 0, h: 0 }));
  for (const c of byCol) {
    let y = (height - (c.reduce((s, i) => s + val[i] * ky, 0) + gap * (c.length - 1))) / 2;
    for (const i of c) { box[i] = { x: cols === 1 ? 0 : (depth[i] * (width - nodeWidth)) / (cols - 1), y, h: Math.max(1, val[i] * ky) }; y += val[i] * ky + gap; }
  }
  const out = L.map((l) => ({ ...l, s: idx.get(l.source)!, t: idx.get(l.target)!, w: l.value * ky, y0: 0, y1: 0 }));
  const outOff = nodes.map(() => 0), inOff = nodes.map(() => 0);
  for (const k of [...out.keys()].sort((a, b) => box[out[a].t].y - box[out[b].t].y)) { const o = out[k]; o.y0 = box[o.s].y + outOff[o.s] + o.w / 2; outOff[o.s] += o.w; }
  for (const k of [...out.keys()].sort((a, b) => box[out[a].s].y - box[out[b].s].y)) { const o = out[k]; o.y1 = box[o.t].y + inOff[o.t] + o.w / 2; inOff[o.t] += o.w; }
  return { box, depth, cols, val, links: out };
}
