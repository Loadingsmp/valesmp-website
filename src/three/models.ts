import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { boxes, headGeometry, pixelGeometry } from "./geometry";
import { KEY_ART, SWORD } from "./masks";

export type Model = { root: THREE.Object3D; size: number; animate?: (time: number, energy: number) => void };

const cache = new Map<string, unknown>();
function once<T>(id: string, make: () => T): T {
  if (!cache.has(id)) cache.set(id, make());
  return cache.get(id) as T;
}

const metal = (color: string, metalness = 0.08, roughness = 0.34) =>
  new THREE.MeshPhysicalMaterial({ color, metalness, roughness, clearcoat: 0.7, clearcoatRoughness: 0.18 });

export function key(id: string): Model {
  const art = KEY_ART[id];
  const { front, side, gem } = art.palette;
  const root = new THREE.Group();
  const deep = id === "netherite" ? 0.55 : id === "common" ? 0.4 : 0.08;
  root.add(new THREE.Mesh(
    once(`key-${id}`, () => pixelGeometry(art.rows, art.gem === "inset" ? "#o" : "#", 2.6, 0.24)),
    once(`key-mat-${id}`, () => [metal(front, deep), metal(side, deep)]),
  ));
  const glass = () => new THREE.MeshPhysicalMaterial({ color: gem, roughness: 0.08, metalness: 0, clearcoat: 1, emissive: gem, emissiveIntensity: 0.25, flatShading: true });
  let animate: Model["animate"];
  if (art.gem === "inset") {
    root.add(new THREE.Mesh(once(`key-gem-${id}`, () => pixelGeometry(art.rows, "o", 3.6, 0.3)), once(`key-gem-mat-${id}`, glass)));
  }
  if (art.gem === "spin" || art.gem === "core") {
    const g = art.gem === "spin" ? new THREE.OctahedronGeometry(1.9, 0) : new RoundedBoxGeometry(3.2, 3.2, 1.1, 2, 0.2);
    const stone = new THREE.Mesh(g, once(`key-gem-mat-${id}`, glass));
    stone.position.y = art.rows.length / 2 - (art.gem === "spin" ? 6.5 : 6);
    root.add(stone);
    if (art.gem === "spin") animate = (t) => { stone.rotation.y = t * 1.6; };
  }
  return { root, size: Math.hypot(art.rows.length, art.rows[0].length) * 0.94, animate };
}

const cage = () => once("cage", () => {
  const list: [number, number, number, number, number, number][] = [];
  const e = 7.4;
  for (const a of [-e, e]) for (const b of [-e, e]) {
    list.push([0, a, b, 16, 1.2, 1.2], [a, 0, b, 1.2, 13.6, 1.2], [a, b, 0, 1.2, 1.2, 13.6]);
  }
  for (const f of [-e, e]) for (const o of [-2.3, 2.3]) {
    list.push([o, 0, f, 0.55, 13.6, 0.5], [0, o, f, 13.6, 0.55, 0.5]);
    list.push([f, 0, o, 0.5, 13.6, 0.55], [f, o, 0, 0.5, 0.55, 13.6]);
    list.push([o, f, 0, 0.55, 0.5, 13.6], [0, f, o, 13.6, 0.5, 0.55]);
  }
  return boxes(list);
});

const loader = new THREE.TextureLoader().setCrossOrigin("anonymous");

export function skin(head: string) {
  return once(`skin-${head}`, () => loader.loadAsync(`https://mc-heads.net/skin/${head}`).then((t) => {
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }).catch(() => null));
}

export function spawner(head: string): Model {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(cage(), once("cage-mat", () => metal("#4d6380", 0.3, 0.4))));
  const inner = new THREE.Group();
  root.add(inner);
  skin(head).then((map) => {
    if (!map) return;
    const h = (map.image as HTMLImageElement).height;
    const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.85, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.35 });
    const over = new THREE.MeshStandardMaterial({ map, roughness: 0.85, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.35, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
    inner.add(new THREE.Mesh(headGeometry(8.6, 0, h), mat), new THREE.Mesh(headGeometry(9.3, 32, h), over));
  });
  let turn = 0;
  let before = 0;
  return {
    root,
    size: 25,
    animate: (t, energy) => {
      turn += Math.min(0.05, t - before) * (0.5 + energy * 5);
      before = t;
      inner.rotation.y = turn;
      inner.position.y = Math.sin(t * 1.8) * 0.5;
    },
  };
}

type Vox = [number, number, number, string, number?];

function voxels(list: Vox[], size = 1) {
  const mesh = new THREE.InstancedMesh(
    once("vox", () => new RoundedBoxGeometry(1, 1, 1, 2, 0.06)),
    new THREE.MeshStandardMaterial({ roughness: 0.75 }),
    list.length,
  );
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  list.forEach(([x, y, z, col, h = 1], i) => {
    m.makeScale(size, size * h, size).setPosition(x * size, (y - (1 - h) / 2) * size, z * size);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.set(col));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const pick = (x: number, y: number, z: number, list: string[]) => list[Math.abs((x * 73 + y * 179 + z * 283) ^ (x * z * 7)) % list.length];

export function island(): Model {
  const v: Vox[] = [];
  const snow = ["#ffffff", "#f6f9ff"];
  const grass = ["#57b53c", "#4ea636", "#62c245"];
  const dirt = ["#a0673f", "#8f5a35", "#ab7147"];
  const stone = ["#9aa1ad", "#888f9b", "#a9b0bb"];
  const R = 9.4;
  for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) {
    const r = Math.hypot(x, z) + Math.sin(x * 1.7 + z * 0.9) * 0.55;
    if (r > R) continue;
    v.push([x, 0, z, pick(x, 0, z, grass)]);
    if (r < R - 0.7 || (x + z) % 3) v.push([x, 1, z, pick(x, 1, z, snow), 0.4]);
    const down = Math.round((R + 0.3 - r) * 0.82 + ((x * 5 + z * 3) & 1));
    for (let y = 1; y <= down; y++) if (r > R - 2.2 || y >= down - 1) v.push([x, -y, z, y < 3 ? pick(x, y, z, dirt) : pick(x, y, z, stone)]);
  }
  const pine = ["#2f9e55", "#28904c", "#37ab5f"];
  const tree = (tx: number, tz: number, tiers: number[]) => {
    for (let y = 1; y <= 2; y++) v.push([tx, y, tz, "#7d5230"]);
    let y = 3;
    tiers.forEach((wide, k) => {
      for (const [w, top] of [[wide, false], [wide - 1, true]] as [number, boolean][]) {
        for (let x = -w; x <= w; x++) for (let z = -w; z <= w; z++) {
          const d = Math.hypot(x, z);
          if (d > w + 0.35) continue;
          v.push([tx + x, y, tz + z, pick(x, y, z, pine)]);
          if (top && d > w - 1.1) v.push([tx + x, y + 1, tz + z, "#ffffff", 0.35]);
        }
        y++;
      }
      if (k === tiers.length - 1) v.push([tx, y, tz, "#2f9e55"], [tx, y + 1, tz, "#ffcf3a"]);
    });
  };
  tree(-2, -3, [4, 3, 2]);
  tree(5, -4, [2, 1]);
  for (let x = 2; x <= 5; x++) for (let z = 3; z <= 6; z++) for (let y = 1; y <= 3; y++) {
    const band = x === 3 || x === 4 ? (z === 4 || z === 5 ? true : true) : z === 4 || z === 5;
    v.push([x, y, z, band ? "#ffd23f" : "#e8393f"]);
  }
  v.push([3, 4, 4, "#ffd23f"], [4, 4, 5, "#ffd23f"], [2.6, 4.3, 5, "#ffd23f"], [4.4, 4.3, 4, "#ffd23f"]);
  v.push([-6, 1, 4, "#5b3a22"], [-6, 2, 4, "#5b3a22"], [-6, 3, 4, "#5b3a22"], [-6, 4, 4, "#ffb02e"], [-6, 5, 4, "#5b3a22", 0.4]);
  const root = new THREE.Group();
  root.add(voxels(v, 0.58));
  const n = 60;
  const flakes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), new THREE.MeshBasicMaterial({ color: "#ffffff" }), n);
  const seed = Array.from({ length: n }, (_, i) => [((i * 37) % 100) / 100, ((i * 61) % 100) / 100, ((i * 17) % 100) / 100]);
  root.add(flakes);
  const m = new THREE.Matrix4();
  return {
    root,
    size: 15.5,
    animate: (t) => {
      seed.forEach(([a, b, c], i) => {
        const y = 11 - (((b + t * (0.05 + c * 0.05)) % 1) * 16);
        flakes.setMatrixAt(i, m.makeTranslation((a - 0.5) * 15 + Math.sin(t + i) * 0.4, y, (c - 0.5) * 15));
      });
      flakes.instanceMatrix.needsUpdate = true;
    },
  };
}

export function swords(): Model {
  const root = new THREE.Group();
  const one = () => {
    const s = new THREE.Group();
    s.add(new THREE.Mesh(once("sw-b", () => pixelGeometry(SWORD, "#", 1.1, 0.18)), once("sw-bm", () => [metal("#5fe3dc", 0.1, 0.2), metal("#1fa39f", 0.1, 0.25)])));
    s.add(new THREE.Mesh(once("sw-g", () => pixelGeometry(SWORD, "g", 1.8, 0.18)), once("sw-gm", () => metal("#e9b23a", 0.35))));
    s.add(new THREE.Mesh(once("sw-h", () => pixelGeometry(SWORD, "h", 1.2, 0.18)), once("sw-hm", () => metal("#7a4c2a"))));
    return s;
  };
  const a = one();
  const b = one();
  a.rotation.z = Math.PI / 4;
  b.rotation.z = -Math.PI / 4;
  a.position.z = 0.8;
  b.position.z = -0.8;
  root.add(a, b);
  return {
    root,
    size: 17,
    animate: (t, energy) => {
      const k = Math.sin(t * 2.2) * (0.03 + energy * 0.12);
      a.rotation.z = Math.PI / 4 - k;
      b.rotation.z = -Math.PI / 4 + k;
    },
  };
}

export function bed(): Model {
  const v: Vox[] = [];
  const wood = ["#b57a45", "#a96f3c", "#bf854e"];
  for (let x = -4; x <= 4; x++) for (let z = -7; z <= 7; z++) {
    const rim = Math.abs(x) === 4 || Math.abs(z) === 7;
    v.push([x, 2, z, pick(x, 2, z, wood)]);
    if (Math.abs(z) === 7) {
      v.push([x, 3, z, pick(x, 3, z, wood)]);
      if (z === -7) v.push([x, 4, z, pick(x, 4, z, wood)], [x, 5, z, pick(x, 5, z, wood)]);
    } else {
      const cover = z > -2;
      v.push([x, 3, z, cover ? "#e5383e" : "#f3f3f6"]);
      if (cover) v.push([x, 4, z, z === -1 ? "#ffffff" : rim ? "#d32f35" : "#f04a4f", z === -1 ? 1 : 0.8]);
      if (!cover && z > -6 && z < -2 && Math.abs(x) < 4) v.push([x, 4, z, "#ffffff", 0.8]);
    }
  }
  for (const x of [-4, 4]) for (const z of [-7, 7]) v.push([x, 1, z, "#8a5830"], [x, 0, z, "#8a5830"]);
  const root = new THREE.Group();
  root.add(voxels(v, 0.72));
  root.position.y = -1.8;
  return { root, size: 13 };
}
