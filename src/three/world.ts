import * as THREE from "three";
import { Voxels } from "./geometry";

const hash = (x: number, y: number, z: number) => Math.abs(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453) % 1;
const of = (list: string[]) => (x: number, y: number, z: number) => list[Math.floor(hash(x, y, z) * list.length)];

const SNOW = of(["#ffffff", "#f7faff", "#eef4ff"]);
const GRASS = of(["#62bf45", "#57b23d", "#6dcb4e"]);
const DIRT = of(["#a26a42", "#94603b", "#ad754b", "#8a5735"]);
const STONE = of(["#98a0ac", "#8a929f", "#a6aeb9", "#7e8693"]);
const PINE = of(["#2c9a53", "#268b4a", "#34a85d", "#23814a"]);
const LOG = of(["#b07a4a", "#a87244", "#b98352"]);
const WINDOW = "#ffd873";
const FIRE = "#ffb03a";

function pine(v: Voxels, tx: number, ty: number, tz: number, tall: number, wide: number) {
  v.box(tx, ty, tz, tx + 1, ty + 4, tz + 1, "#7a5030");
  const tiers = Math.round(tall / 6);
  for (let y = 0; y < tall; y++) {
    const part = y / tall;
    const saw = 1 - ((y / tall) * tiers) % 1;
    const r = (1 - part) * wide * (0.68 + saw * 0.42) + 0.5;
    for (let x = -Math.ceil(r); x <= Math.ceil(r) + 1; x++) for (let z = -Math.ceil(r); z <= Math.ceil(r) + 1; z++) {
      const d = Math.hypot(x - 0.5, z - 0.5) + hash(x, y, z) * 0.7;
      if (d > r) continue;
      v.put(tx + x, ty + 4 + y, tz + z, PINE(x, y, z));
    }
  }
  const top = ty + 4 + tall;
  for (let x = -wide - 2; x <= wide + 2; x++) for (let z = -wide - 2; z <= wide + 2; z++) {
    for (let y = top; y > ty + 4; y--) {
      if (!v.has(tx + x, y, tz + z)) continue;
      if (!v.has(tx + x, y + 1, tz + z) && hash(x, y, z + 9) > 0.32) v.put(tx + x, y, tz + z, SNOW(x, y, z));
    }
  }
}

function cabin(v: Voxels, x0: number, y0: number, z0: number) {
  const w = 14;
  const d = 11;
  const wall = 8;
  v.box(x0, y0, z0, x0 + w, y0 + wall, z0 + d, (x, y, z) => {
    const edge = x === x0 || x === x0 + w || z === z0 || z === z0 + d;
    if (!edge) return null;
    const post = (x === x0 || x === x0 + w) && (z === z0 || z === z0 + d);
    return post ? "#7a4d2b" : y % 2 ? LOG(x, y, z) : "#9a663c";
  });
  const front = z0 + d;
  v.box(x0 + 6, y0, front, x0 + 8, y0 + 5, front, "#6b3f22");
  v.put(x0 + 8, y0 + 3, front + 1, "#ffc62b");
  for (const wx of [x0 + 2, x0 + 10]) v.box(wx, y0 + 3, front, wx + 2, y0 + 5, front, WINDOW);
  for (const wz of [z0 + 4]) for (const side of [x0, x0 + w]) v.box(side, y0 + 3, wz, side, y0 + 5, wz + 2, WINDOW);
  const mid = z0 + d / 2;
  const rise = Math.ceil(d / 2) + 2;
  for (let x = x0 - 1; x <= x0 + w + 1; x++) for (let z = z0 - 2; z <= z0 + d + 2; z++) {
    const h = y0 + wall + rise - Math.round(Math.abs(z - mid));
    v.put(x, h, z, "#8c3b33");
    v.put(x, h + 1, z, SNOW(x, h, z));
    if (hash(x, 3, z) > 0.4) v.put(x, h + 2, z, SNOW(x, h, z));
    if (x >= x0 && x <= x0 + w && z >= z0 && z <= z0 + d) for (let y = y0 + wall; y < h; y++) if (x === x0 || x === x0 + w) v.put(x, y, z, LOG(x, y, z));
  }
  v.box(x0 + 10, y0 + wall + 3, z0 + 2, x0 + 12, y0 + wall + 10, z0 + 4, STONE);
  v.box(x0 + 10, y0 + wall + 11, z0 + 2, x0 + 12, y0 + wall + 11, z0 + 4, "#ffffff");
}

export function buildIsland() {
  const v = new Voxels();
  const R = 25;
  const rim = (x: number, z: number) => {
    const a = Math.atan2(z, x);
    return R + Math.sin(a * 3 + 0.6) * 2.2 + Math.sin(a * 7) * 1.1;
  };
  for (let x = -30; x <= 30; x++) for (let z = -30; z <= 30; z++) {
    const r = Math.hypot(x, z);
    const e = rim(x, z);
    if (r > e) continue;
    const part = r / e;
    const deep = Math.round((1 - part ** 2.4) * 19 + hash(x >> 1, 1, z >> 1) * 4 + 2);
    const pond = Math.hypot((x + 13) * 1, (z - 13) * 1.15) < 6.2;
    for (let y = 0; y > -deep; y--) {
      if (part < 0.8 && y < -2 && y > -deep + 4) continue;
      v.put(x, y, z, y === 0 ? GRASS(x, y, z) : y > -5 - hash(x, 5, z) * 2 ? DIRT(x, y, z) : STONE(x, y, z));
    }
    if (pond) v.put(x, 0, z, Math.hypot(x + 13, (z - 13) * 1.15) < 5.2 ? (hash(x, 2, z) > 0.86 ? "#d8f5ff" : "#93d9fb") : "#e6f3ff");
    else if (part < 0.965 || hash(x, 0, z) > 0.5) {
      v.put(x, 1, z, SNOW(x, 1, z));
      if (part < 0.8 && hash(x >> 2, 8, z >> 2) > 0.62) v.put(x, 2, z, SNOW(x, 2, z));
    }
  }
  for (let z = 3; z < 24; z++) {
    const c = Math.round(Math.sin(z * 0.28) * 2.4) + 3;
    for (let x = c - 1; x <= c + 2; x++) if (Math.hypot(x, z) < rim(x, z) - 1) {
      v.cut(x, 2, z);
      v.put(x, 1, z, hash(x, 4, z) > 0.45 ? "#c7ced9" : "#aeb7c5");
    }
  }
  cabin(v, -3, 2, -9);
  pine(v, -16, 2, -8, 27, 8);
  pine(v, 16, 2, -13, 21, 6);
  pine(v, 19, 2, 4, 14, 5);
  pine(v, -8, 2, -18, 19, 6);
  const gx = 12;
  const gz = 13;
  v.box(gx, 2, gz, gx + 6, 7, gz + 6, (x, _y, z) => (x === gx + 3 || z === gz + 3 ? "#ffd23f" : "#e8373f"));
  v.box(gx, 7, gz, gx + 6, 7, gz + 6, (x, _y, z) => (x === gx + 3 || z === gz + 3 ? "#ffe07a" : "#ff5a5f"));
  for (const [x, y, z] of [[2, 8, 3], [1, 9, 3], [2, 9, 3], [4, 8, 3], [5, 9, 3], [4, 9, 3], [3, 8, 3]]) v.put(gx + x, y, gz + z, "#ffd23f");
  v.box(9, 2, 8, 12, 4, 10, (x, _y, z) => (x === 9 || x === 12 ? "#ffd23f" : z === 9 ? "#f3f7ff" : "#3aa0ff"));
  v.ball(-18, 5, 3, 3.4, SNOW);
  v.ball(-18, 10, 3, 2.5, SNOW);
  v.put(-17, 11, 5, "#2b2f38");
  v.put(-19, 11, 5, "#2b2f38");
  v.put(-18, 10, 6, "#ff8a2b");
  v.box(-20, 12, 1, -16, 12, 5, "#2b2f38");
  v.box(-19, 13, 2, -17, 15, 4, (_x, y) => (y === 13 ? "#e8373f" : "#2b2f38"));
  const lx = -3;
  v.box(lx, 2, 14, lx, 11, 14, "#3b4252");
  v.box(lx - 1, 12, 13, lx + 1, 14, 15, (x, y, z) => ((x === lx - 1 || x === lx + 1) && (z === 13 || z === 15) ? "#3b4252" : FIRE));
  v.box(lx - 1, 15, 13, lx + 1, 15, 15, "#ffffff");
  return v.mesh(0.25, [WINDOW, FIRE]);
}

type Tone = (x: number, y: number, z: number) => string;

function disc(v: Voxels, R: number, top: Tone, side: Tone, core: Tone, deep = 11) {
  for (let x = -R - 2; x <= R + 2; x++) for (let z = -R - 2; z <= R + 2; z++) {
    const r = Math.hypot(x, z) + Math.sin(Math.atan2(z, x) * 5 + R) * 0.8;
    if (r > R) continue;
    const down = Math.round((1 - (r / R) ** 2.2) * deep + hash(x >> 1, 1, z >> 1) * 3 + 3);
    for (let y = 0; y > -down; y--) v.put(x, y, z, y === 0 ? top(x, y, z) : y > -4 - hash(x, 5, z) * 2 ? side(x, y, z) : core(x, y, z));
  }
}

function crystal(v: Voxels, x: number, z: number, tall: number, wide: number, leanX: number, leanZ: number, tones: string[]) {
  for (let y = 0; y < tall; y++) {
    const part = y / tall;
    const r = part < 0.62 ? wide : wide * (1 - (part - 0.62) / 0.42);
    const cx = x + leanX * y;
    const cz = z + leanZ * y;
    for (let a = Math.floor(cx - r); a <= Math.ceil(cx + r); a++) for (let b = Math.floor(cz - r); b <= Math.ceil(cz + r); b++) {
      const d = Math.abs(a - cx) + Math.abs(b - cz);
      if (d > r * 1.25) continue;
      const lit = a - cx + (b - cz) * 0.6;
      v.put(a, y + 1, b, part > 0.86 ? tones[0] : lit < -r * 0.3 ? tones[1] : lit > r * 0.45 ? tones[3] : tones[2]);
    }
  }
}

export function buildPremium() {
  const v = new Voxels();
  const ice = of(["#c9f8ff", "#b2f1fb", "#d9fbff"]);
  const stone = of(["#5f7f95", "#57748a", "#6a8ba1"]);
  disc(v, 15, ice, (x, y, z) => (hash(x >> 1, y >> 1, z >> 1) > 0.78 ? "#4fe3f2" : stone(x, y, z)), (x, y, z) => (hash(x >> 1, y >> 1, z >> 1) > 0.84 ? "#35c9dd" : stone(x, y, z)));
  const t = ["#ffffff", "#a9f6ff", "#45d8ea", "#1aa5bf"];
  crystal(v, -10, -5, 27, 2.6, -0.1, -0.04, t);
  crystal(v, -6, -9, 17, 2, 0.02, -0.12, t);
  crystal(v, -12, 1, 10, 1.6, -0.2, 0.06, t);
  crystal(v, 10, -6, 20, 2.3, 0.13, -0.05, t);
  crystal(v, 12, 0, 9, 1.5, 0.2, 0.05, t);
  crystal(v, 8, 9, 5, 1.2, 0.1, 0.1, t);
  return v.mesh(0.95);
}

export function buildUltimate() {
  const v = new Voxels();
  const lava = of(["#ffb52e", "#ff8a1c", "#ffd24a"]);
  const rock = of(["#3a3038", "#322931", "#443841", "#2c242b"]);
  const crack = (x: number, z: number) => Math.abs(Math.sin(x * 0.42 + Math.sin(z * 0.5) * 1.5) + Math.cos(z * 0.38 - x * 0.17)) < 0.24;
  disc(v, 15, (x, y, z) => (crack(x, z) && Math.hypot(x, z) > 5 ? lava(x, y, z) : rock(x, y, z)), rock, rock);
  const post = (x: number, z: number, tall: number) => {
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      const h = tall - Math.floor(hash(x + a, 2, z + b) * 5);
      for (let y = 1; y <= h; y++) v.put(x + a, y, z + b, hash((x + a) * 3, y >> 1, (z + b) * 3) > 0.86 ? lava(x + a, y, z + b) : rock(x + a, y, z + b));
      v.put(x + a, h + 1, z + b, a + b === 2 ? "#ffd24a" : "#5a4a54");
    }
  };
  post(-12, -6, 24);
  post(-9, -10, 15);
  post(-13, 0, 9);
  post(9, -8, 19);
  post(11, -3, 11);
  post(7, 9, 3);
  for (const [x, z] of [[-3, 14], [-2, 14], [11, 8]]) for (let y = 0; y > -9 - x % 3; y--) v.put(x, y, z, lava(x, y, z));
  return v.mesh(0.95, ["#ffb52e", "#ff8a1c", "#ffd24a"]);
}

export function buildEternal() {
  const v = new Voxels();
  const calcite = of(["#f4f1ff", "#e8e3fb", "#fbf9ff"]);
  const bud = of(["#8f7ff0", "#7f6de6", "#a093f7", "#7262d8"]);
  disc(v, 15, (x, y, z) => (Math.hypot(x, z) > 10.5 + hash(x, 3, z) * 2 ? calcite(x, y, z) : bud(x, y, z)), bud, of(["#4a3f9c", "#54489f", "#41378c"]));
  const t = ["#ffffff", "#ded6ff", "#a797ff", "#6f5de0"];
  for (const [x, z, h, w, a, b] of [[-11, -4, 18, 2.1, -0.16, -0.03], [-8, -8, 25, 2.4, -0.05, -0.08], [-13, 2, 9, 1.5, -0.24, 0.05], [9, -8, 22, 2.3, 0.08, -0.08], [12, -3, 14, 1.8, 0.2, -0.02], [13, 3, 7, 1.3, 0.24, 0.08], [-9, 9, 5, 1.2, -0.1, 0.12]]) crystal(v, x, z, h, w, a, b, t);
  return v.mesh(0.95);
}

export function buildVale() {
  const v = new Voxels();
  const gold = of(["#ffcf3a", "#ffc021", "#ffd95c"]);
  disc(v, 15, (x, y, z) => (Math.hypot(x, z) > 12.4 ? gold(x, y, z) : GRASS(x, y, z)), DIRT, STONE);
  const t = ["#f4ffd9", "#c9ff5a", "#7fe02a", "#3f9e14"];
  crystal(v, -10, -6, 30, 2.8, -0.08, -0.05, t);
  crystal(v, 10, -7, 24, 2.5, 0.1, -0.05, t);
  crystal(v, -12, 1, 13, 1.9, -0.2, 0.03, t);
  crystal(v, 13, 0, 11, 1.7, 0.2, 0.05, t);
  crystal(v, -5, -10, 16, 2, -0.02, -0.12, t);
  for (const [x, z] of [[-8, 8], [9, 8], [3, 11], [-3, 10], [6, -4]]) {
    v.put(x, 1, z, "#3f9e2f");
    v.put(x, 2, z, hash(x, 1, z) > 0.5 ? "#ff8a1c" : "#ffffff");
  }
  return v.mesh(0.95);
}

export function buildLanding() {
  const v = new Voxels();
  disc(v, 16, GRASS, DIRT, STONE);
  for (let x = -16; x <= 16; x++) for (let z = -16; z <= 16; z++) {
    if (!v.has(x, 0, z)) continue;
    v.put(x, 1, z, SNOW(x, 1, z));
    if (Math.hypot(x, z) > 7 && Math.hypot(x, z) < 14 && hash(x >> 2, 8, z >> 2) > 0.55) v.put(x, 2, z, SNOW(x, 2, z));
  }
  pine(v, -11, 2, -7, 24, 6);
  pine(v, 11, 2, -8, 17, 5);
  return v.mesh(0.9);
}

export function buildBed() {
  const v = new Voxels();
  const wood = of(["#b9824c", "#ae7743", "#c48d56"]);
  const red = of(["#ea3b43", "#e0343c", "#f0474e"]);
  const wool = of(["#ffffff", "#f3f5fa", "#e9edf5"]);
  const R = 17;
  for (let x = -20; x <= 20; x++) for (let z = -22; z <= 22; z++) {
    const r = Math.max(Math.abs(x) * 1.18, Math.abs(z) * 0.98) * 0.55 + Math.hypot(x * 1.15, z * 0.98) * 0.45;
    if (r > R) continue;
    const down = Math.round((1 - (r / R) ** 2) * 9 + hash(x >> 1, 2, z >> 1) * 3 + 1);
    for (let y = -1; y > -1 - down; y--) v.put(x, y, z, y === -1 ? (((x >> 2) + (z >> 2)) & 1 ? "#ffcf4a" : "#ffc02e") : of(["#efe3b4", "#e6d9a5", "#f5ebc3"])(x, y, z));
  }
  const X = 7;
  const Z = 13;
  for (const x of [-X, X - 1]) for (const z of [-Z, Z - 1]) v.box(x, 0, z, x + 1, 3, z + 1, "#8d5a33");
  v.box(-X, 3, -Z, X, 5, Z, wood);
  v.box(-X, 6, -Z, X, 13, -Z + 1, wood);
  v.box(-X, 14, -Z, X, 14, -Z + 1, "#8d5a33");
  v.box(-X, 6, Z - 1, X, 8, Z, wood);
  v.box(-X + 1, 6, -Z + 2, X - 1, 8, Z - 2, wool);
  v.box(-X, 5, -4, X, 9, Z - 2, (x, y, z) => (Math.abs(x) === X && y > 8 ? null : z < -1 ? wool(x, y, z) : red(x, y, z)));
  v.box(-X + 2, 9, -Z + 3, X - 2, 11, -6, (x, y, z) => (y === 11 && (Math.abs(x) === X - 2 || z === -Z + 3 || z === -6) ? null : wool(x, y, z)));
  return v.mesh(0.36);
}

export function smoke(at: THREE.Vector3) {
  const n = 9;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.85, roughness: 1 }), n);
  const m = new THREE.Matrix4();
  return {
    mesh,
    tick: (t: number) => {
      for (let i = 0; i < n; i++) {
        const k = (t * 0.13 + i / n) % 1;
        const s = 0.3 + Math.sin(k * Math.PI) * 0.75;
        m.makeRotationY(k * 3 + i).scale(new THREE.Vector3(s, s, s)).setPosition(at.x + Math.sin(k * 4 + i) * 0.35 + k * 1.6, at.y + k * 5.2, at.z);
        mesh.setMatrixAt(i, m);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

export function snowfall(n: number, wide: number, top: number, low: number) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), new THREE.MeshBasicMaterial({ color: "#ffffff" }), n);
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4();
  return {
    mesh,
    tick: (t: number) => {
      for (let i = 0; i < n; i++) {
        const k = (hash(i, 1, 2) + t * (0.035 + hash(i, 3, 1) * 0.04)) % 1;
        const s = 0.7 + hash(i, 5, 5) * 1.1;
        m.makeScale(s, s, s).setPosition((hash(i, 7, 3) - 0.5) * wide + Math.sin(t * 0.8 + i) * 0.5, top - k * (top - low), (hash(i, 2, 9) - 0.5) * wide);
        mesh.setMatrixAt(i, m);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
