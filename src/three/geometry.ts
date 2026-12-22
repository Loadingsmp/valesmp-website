import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type P = [number, number];

function loops(cells: Set<string>): P[][] {
  const has = (x: number, y: number) => cells.has(`${x},${y}`);
  const out = new Map<string, P[]>();
  const edge = (a: P, b: P) => {
    const k = a.join();
    out.set(k, [...(out.get(k) || []), b]);
  };
  for (const c of cells) {
    const [x, y] = c.split(",").map(Number);
    if (!has(x, y - 1)) edge([x, y], [x + 1, y]);
    if (!has(x + 1, y)) edge([x + 1, y], [x + 1, y + 1]);
    if (!has(x, y + 1)) edge([x + 1, y + 1], [x, y + 1]);
    if (!has(x - 1, y)) edge([x, y + 1], [x, y]);
  }
  const found: P[][] = [];
  while (out.size) {
    const start = out.keys().next().value as string;
    let at = start.split(",").map(Number) as P;
    let dir: P = [0, 0];
    const path: P[] = [];
    do {
      const k = at.join();
      const next = out.get(k)!;
      let pick = 0;
      if (next.length > 1) pick = Math.max(0, next.findIndex((n) => dir[0] * (n[1] - at[1]) - dir[1] * (n[0] - at[0]) > 0));
      const [to] = next.splice(pick, 1);
      if (!next.length) out.delete(k);
      const d: P = [to[0] - at[0], to[1] - at[1]];
      if (d[0] !== dir[0] || d[1] !== dir[1]) path.push(at);
      dir = d;
      at = to;
    } while (at.join() !== start);
    found.push(path);
  }
  return found;
}

const area = (p: P[]) => p.reduce((s, [x, y], i) => {
  const [a, b] = p[(i + 1) % p.length];
  return s + x * b - a * y;
}, 0) / 2;

function inside([x, y]: P, poly: P[]) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

export function pixelGeometry(rows: string[], letters: string, depth: number, bevel = 0.16) {
  const cells = new Set<string>();
  rows.forEach((r, y) => [...r].forEach((c, x) => letters.includes(c) && cells.add(`${x},${y}`)));
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const all = loops(cells);
  const solid = all.filter((l) => area(l) > 0);
  const holes = all.filter((l) => area(l) < 0);
  const place = ([x, y]: P) => new THREE.Vector2(x - w / 2, h / 2 - y);
  const shapes = solid.map((l) => {
    const shape = new THREE.Shape(l.map(place));
    for (const hole of holes) {
      const probe: P = [hole[0][0] + 0.5, hole[0][1] - 0.5];
      const probes: P[] = [probe, [hole[0][0] - 0.5, hole[0][1] - 0.5], [hole[0][0] - 0.5, hole[0][1] + 0.5], [hole[0][0] + 0.5, hole[0][1] + 0.5]];
      const own = probes.find((p) => inside(p, hole));
      if (own && inside(own, l)) shape.holes.push(new THREE.Path(hole.map(place)));
    }
    return shape;
  });
  const g = new THREE.ExtrudeGeometry(shapes, {
    depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 1,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}

export function boxes(list: [number, number, number, number, number, number][]) {
  const parts = list.map(([x, y, z, w, h, d]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return g;
}

export function headGeometry(size: number, u0: number, height: number) {
  const g = new THREE.BoxGeometry(size, size, size);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const faces = [[16, 8], [0, 8], [8, 0], [16, 0], [8, 8], [24, 8]];
  faces.forEach(([x, y], f) => {
    const l = (x + u0) / 64;
    const r = (x + u0 + 8) / 64;
    const t = 1 - y / height;
    const b = 1 - (y + 8) / height;
    [[l, t], [r, t], [l, b], [r, b]].forEach(([u, v], i) => uv.setXY(f * 4 + i, u, v));
  });
  return g;
}
