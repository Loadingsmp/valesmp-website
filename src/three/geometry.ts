import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { board } from "./stage";
import { gloss, lamp, matte } from "./paint";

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

export function pixelObject(art: { rows: string[]; ramps: Record<string, [string, string, string]> }, depth: number, metalness: number, bevel = 0.2) {
  const { rows, ramps } = art;
  const letters = Object.keys(ramps).join("");
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const at = (x: number, y: number) => rows[y]?.[x] ?? ".";
  const full = (x: number, y: number) => letters.includes(at(x, y));
  const res = 8;
  const across = w + 3;
  const canvas = board(across * res, h * res);
  const c = canvas.getContext("2d") as CanvasRenderingContext2D;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!full(x, y)) continue;
    const [light, mid, dark] = ramps[at(x, y)];
    const lit = !full(x, y - 1) || !full(x - 1, y);
    const shade = !full(x, y + 1) || !full(x + 1, y);
    c.fillStyle = lit && !shade ? light : shade && !lit ? dark : mid;
    c.fillRect(x * res, y * res, res, res);
  }
  c.fillStyle = "#ffffff";
  c.fillRect((w + 1) * res, 0, res * 2, h * res);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  map.anisotropy = 4;
  map.repeat.set(1 / across, 1 / h);
  map.offset.set(w / 2 / across, 0.5);
  const g = pixelGeometry(rows, letters, depth, bevel);
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const uv = g.attributes.uv;
  const tint = new Float32Array(pos.count * 3).fill(1);
  const col = new THREE.Color();
  const flat = g.groups.filter((p) => p.materialIndex === 0);
  for (let i = 0; i < pos.count; i++) {
    if (flat.some((p) => i >= p.start && i < p.start + p.count)) continue;
    uv.setXY(i, w / 2 + 2, 0);
    const px = pos.getX(i) + w / 2 - nor.getX(i) * 0.45;
    const py = h / 2 - pos.getY(i) + nor.getY(i) * 0.45;
    let best = "#";
    let near = 9;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const cx = Math.floor(px) + dx;
      const cy = Math.floor(py) + dy;
      if (!full(cx, cy)) continue;
      const d = Math.hypot(cx + 0.5 - px, cy + 0.5 - py);
      if (d < near) {
        near = d;
        best = at(cx, cy);
      }
    }
    col.set(ramps[best][Math.abs(nor.getZ(i)) > 0.3 ? 0 : 1]);
    tint.set([col.r, col.g, col.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(tint, 3));
  g.clearGroups();
  const mesh = new THREE.Mesh(g, gloss(metalness, 0.32, 0.6, 0.2, map));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

const SIDES: { n: P3; u: P3; v: P3; light: number }[] = [
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1], light: 1 },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], light: 1 },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0], light: 1 },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], light: 0.8 },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], light: 1 },
  { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0], light: 1 },
];
type P3 = [number, number, number];
const SHADE = [0.42, 0.62, 0.82, 1];

export class Voxels {
  cells = new Map<number, string>();
  id = (x: number, y: number, z: number) => (x + 128) * 65536 + (y + 128) * 256 + z + 128;
  put(x: number, y: number, z: number, c: string) {
    this.cells.set(this.id(Math.round(x), Math.round(y), Math.round(z)), c);
  }
  has(x: number, y: number, z: number) {
    return this.cells.has(this.id(x, y, z));
  }
  cut(x: number, y: number, z: number) {
    this.cells.delete(this.id(x, y, z));
  }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: string | ((x: number, y: number, z: number) => string | null)) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const k = typeof c === "string" ? c : c(x, y, z);
      if (k) this.put(x, y, z, k);
    }
  }
  ball(cx: number, cy: number, cz: number, r: number, c: (x: number, y: number, z: number) => string) {
    const q = Math.ceil(r);
    for (let x = -q; x <= q; x++) for (let y = -q; y <= q; y++) for (let z = -q; z <= q; z++) {
      if (x * x + y * y + z * z <= r * r) this.put(cx + x, cy + y, cz + z, c(cx + x, cy + y, cz + z));
    }
  }
  outside() {
    const low = [255, 255, 255];
    const top = [0, 0, 0];
    for (const id of this.cells.keys()) {
      [Math.floor(id / 65536), Math.floor((id % 65536) / 256), id % 256].forEach((v, i) => {
        low[i] = Math.min(low[i], v - 1);
        top[i] = Math.max(top[i], v + 1);
      });
    }
    const [w, h, d] = [0, 1, 2].map((i) => top[i] - low[i] + 1);
    const seen = new Uint8Array(w * h * d);
    const heap = new Int32Array(w * h * d);
    let n = 1;
    seen[0] = 1;
    while (n) {
      const at = heap[--n];
      const z = at % d;
      const y = Math.floor(at / d) % h;
      const x = Math.floor(at / d / h);
      const visit = (a: number, b: number, c: number) => {
        if (a < 0 || b < 0 || c < 0 || a >= w || b >= h || c >= d) return;
        const to = (a * h + b) * d + c;
        if (seen[to] || this.cells.has((a + low[0]) * 65536 + (b + low[1]) * 256 + c + low[2])) return;
        seen[to] = 1;
        heap[n++] = to;
      };
      visit(x + 1, y, z);
      visit(x - 1, y, z);
      visit(x, y + 1, z);
      visit(x, y - 1, z);
      visit(x, y, z + 1);
      visit(x, y, z - 1);
    }
    return (x: number, y: number, z: number) => seen[((x + 128 - low[0]) * h + y + 128 - low[1]) * d + z + 128 - low[2]] === 1;
  }
  mesh(size: number, glowing: string[] = []) {
    const open = this.outside();
    const pos: number[] = [];
    const nor: number[] = [];
    const col: number[] = [];
    const index: number[] = [];
    const lit: number[] = [];
    const c = new THREE.Color();
    for (const [id, tone] of this.cells) {
      const x = Math.floor(id / 65536) - 128;
      const y = Math.floor((id % 65536) / 256) - 128;
      const z = (id % 256) - 128;
      const glow = glowing.includes(tone);
      c.set(tone);
      for (const { n, u, v, light } of SIDES) {
        if (!open(x + n[0], y + n[1], z + n[2])) continue;
        const o = pos.length / 3;
        const ao: number[] = [];
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const s1 = this.has(x + n[0] + u[0] * a, y + n[1] + u[1] * a, z + n[2] + u[2] * a);
          const s2 = this.has(x + n[0] + v[0] * b, y + n[1] + v[1] * b, z + n[2] + v[2] * b);
          const k = this.has(x + n[0] + u[0] * a + v[0] * b, y + n[1] + u[1] * a + v[1] * b, z + n[2] + u[2] * a + v[2] * b);
          const level = s1 && s2 ? 0 : 3 - Number(s1) - Number(s2) - Number(k);
          const m = glow ? 1 : SHADE[level] * light;
          ao.push(level);
          pos.push((x + (n[0] + u[0] * a + v[0] * b) / 2) * size, (y + (n[1] + u[1] * a + v[1] * b) / 2) * size, (z + (n[2] + u[2] * a + v[2] * b) / 2) * size);
          nor.push(...n);
          col.push(c.r * m, c.g * m, c.b * m);
        }
        const into = glow ? lit : index;
        if (ao[0] + ao[2] > ao[1] + ao[3]) into.push(o, o + 1, o + 2, o, o + 2, o + 3);
        else into.push(o + 1, o + 2, o + 3, o + 1, o + 3, o);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex([...index, ...lit]);
    if (lit.length) {
      g.addGroup(0, index.length, 0);
      g.addGroup(index.length, lit.length, 1);
    }
    const mesh = new THREE.Mesh(g, lit.length ? [matte, lamp] : matte);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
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
