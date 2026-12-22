import * as THREE from "three";
import { boxes, headGeometry, pixelObject } from "./geometry";
import { KEY_ART, SWORD } from "./masks";
import { buildBed, buildIsland, buildPlinth, smoke, snowfall } from "./world";

export type Look = { x: number; y: number };
export type Model = {
  root: THREE.Object3D;
  size: number;
  free?: boolean;
  animate?: (time: number, energy: number, dt: number, look: Look) => void;
  set?: (state: string) => void;
};

const cache = new Map<string, unknown>();
function once<T>(id: string, make: () => T): T {
  if (!cache.has(id)) cache.set(id, make());
  return cache.get(id) as T;
}

const ease = (dt: number, k: number) => 1 - Math.exp(-dt * k);

export function key(id: string): Model {
  const art = KEY_ART[id];
  const root = new THREE.Group();
  root.add(once(`key-${id}`, () => pixelObject(art, 2.6, art.metal, 0.22)).clone());
  let animate: Model["animate"];
  if (art.gem !== "none") {
    const g = once(`stone-${id}`, () => (art.gem === "spin" ? new THREE.OctahedronGeometry(1.75, 0) : new THREE.BoxGeometry(3.1, 3.1, 1.2)));
    const m = once(`stone-mat-${id}`, () => new THREE.MeshPhysicalMaterial({ color: art.stone, roughness: 0.08, clearcoat: 1, emissive: art.stone, emissiveIntensity: 0.3, flatShading: true }));
    const stone = new THREE.Mesh(g, m);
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

async function fetchSkin(head: string) {
  for (let i = 0; i < 4; i++) {
    try {
      const t = await loader.loadAsync(`https://mc-heads.net/skin/${head}${i ? `?again=${i}` : ""}`);
      t.magFilter = THREE.NearestFilter;
      t.minFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    } catch {
      await new Promise((r) => setTimeout(r, 700 * (i + 1)));
    }
  }
  return null;
}

export function skin(head: string) {
  return once(`skin-${head}`, () => fetchSkin(head).then((t) => {
    if (!t) cache.delete(`skin-${head}`);
    return t;
  }));
}

function headOf(map: THREE.Texture) {
  const g = new THREE.Group();
  const h = (map.image as HTMLImageElement).height;
  const lit = { map, roughness: 0.85, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.28 };
  const a = new THREE.Mesh(headGeometry(8.6, 0, h), new THREE.MeshStandardMaterial(lit));
  const b = new THREE.Mesh(headGeometry(9.3, 32, h), new THREE.MeshStandardMaterial({ ...lit, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }));
  a.castShadow = true;
  g.add(a, b);
  return g;
}

export function spawner(head: string, stage = false): Model {
  const root = new THREE.Group();
  const bars = new THREE.Mesh(cage(), once("cage-mat", () => new THREE.MeshPhysicalMaterial({ color: "#4d6380", metalness: 0.3, roughness: 0.4, clearcoat: 0.5 })));
  bars.castShadow = bars.receiveShadow = true;
  root.add(bars);
  const spin = new THREE.Group();
  root.add(spin);
  let now: THREE.Group | null = null;
  let want = "";
  let pop = 1;
  const set = (id: string) => {
    want = id;
    skin(id).then((map) => {
      if (!map || want !== id) return;
      if (now) spin.remove(now);
      now = headOf(map);
      spin.add(now);
      pop = stage ? 0 : 1;
    });
  };
  set(head);
  const n = 34;
  const fire = stage ? new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff" }), n) : null;
  const m = new THREE.Matrix4();
  if (fire) {
    ["#ffd84a", "#ff9a2e", "#ff5a2e"].forEach((c, k) => {
      for (let i = k; i < n; i += 3) fire.setColorAt(i, new THREE.Color(c));
    });
    root.add(fire);
  }
  let turn = 0;
  let speed = 0.6;
  return {
    root,
    size: 25,
    set,
    animate: (t, energy, dt) => {
      if (pop < 1) {
        if (pop === 0) speed = 16;
        pop = Math.min(1, pop + dt * 2.2);
      }
      speed += (0.6 + energy * 4 - speed) * ease(dt, 2.2);
      turn += dt * speed;
      spin.rotation.y = turn;
      spin.position.y = Math.sin(t * 1.8) * 0.5;
      const back = 1 + 2.2 * (pop - 1) ** 3 + 1.2 * (pop - 1) ** 2;
      spin.scale.setScalar(Math.max(0.01, back));
      if (fire) {
        for (let i = 0; i < n; i++) {
          const k = (t * (0.35 + (i % 5) * 0.06) + i * 0.137) % 1;
          const s = Math.max(0.001, (1 - k) * 0.95);
          const a = i * 2.4;
          const r = 5.2 + (i % 4) * 1.1;
          m.makeScale(s, s, s).setPosition(Math.cos(a) * r, -6 + k * 15, Math.sin(a) * r);
          fire.setMatrixAt(i, m);
        }
        fire.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

export function show(id: string): Model {
  const root = new THREE.Group();
  const names = Object.keys(KEY_ART);
  const items = names.map((n) => {
    const k = key(n);
    const lean = new THREE.Group();
    lean.rotation.z = -0.62;
    lean.add(k.root);
    const hold = new THREE.Group();
    hold.add(lean);
    root.add(hold);
    return { k, hold };
  });
  let goal = names.indexOf(id);
  let at = goal;
  return {
    root,
    size: 23,
    set: (s) => { goal = names.indexOf(s); },
    animate: (t, energy, dt) => {
      at += (goal - at) * ease(dt, 5.5);
      items.forEach(({ k, hold }, i) => {
        const d = i - at;
        const far = Math.abs(d);
        hold.visible = far < 0.98;
        if (!hold.visible) return;
        hold.position.set(d * 30, -(far ** 2) * 9, -far * 26);
        hold.rotation.set(0, d * 5.2, d * -0.9);
        k.animate?.(t, energy, dt, { x: 0, y: 0 });
      });
    },
  };
}

const BODY = {
  head: [0, 0, 8, 8, 8, 32, 0],
  body: [16, 16, 8, 12, 4, 16, 32],
  armR: [40, 16, 4, 12, 4, 40, 32],
  armL: [32, 48, 4, 12, 4, 48, 48],
  legR: [0, 16, 4, 12, 4, 0, 32],
  legL: [16, 48, 4, 12, 4, 0, 48],
} as const;

function limb(u: number, v: number, w: number, h: number, d: number, grow: number, wide = w) {
  const g = new THREE.BoxGeometry(wide + grow, h + grow, d + grow);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const faces: [number, number, number, number][] = [
    [u + d + wide, v + d, d, h], [u, v + d, d, h], [u + d, v, wide, d], [u + d + wide, v, wide, d], [u + d, v + d, wide, h], [u + d * 2 + wide, v + d, wide, h],
  ];
  faces.forEach(([x, y, a, b], f) => {
    [[x, y], [x + a, y], [x, y + b], [x + a, y + b]].forEach(([p, q], i) => uv.setXY(f * 4 + i, p / 64, 1 - q / 64));
  });
  return g;
}

function slim(map: THREE.Texture) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(map.image as HTMLImageElement, 0, 0);
  return x.getImageData(54, 20, 1, 1).data[3] === 0;
}

function person(map: THREE.Texture) {
  const root = new THREE.Group();
  const old = (map.image as HTMLImageElement).height < 64;
  const thin = !old && slim(map);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
  const over = new THREE.MeshStandardMaterial({ map, roughness: 0.9, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
  const part = (id: keyof typeof BODY, x: number, y: number, drop: number) => {
    const [u, v, w, h, d, ou, ov] = BODY[old && id === "armL" ? "armR" : old && id === "legL" ? "legR" : id];
    const wide = thin && id.startsWith("arm") ? 3 : w;
    const hold = new THREE.Group();
    hold.position.set(x, y, 0);
    const a = new THREE.Mesh(limb(u, v, w, h, d, 0, wide), mat);
    a.position.y = drop;
    a.castShadow = a.receiveShadow = true;
    hold.add(a);
    if (!old || id === "head") {
      const b = new THREE.Mesh(limb(ou, ov, w, h, d, id === "head" ? 0.9 : 0.5, wide), over);
      b.position.y = drop;
      hold.add(b);
    }
    if (old) {
      const s = a.geometry.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < s.count; i++) s.setY(i, 1 - (1 - s.getY(i)) * 2);
    }
    root.add(hold);
    return hold;
  };
  const side = thin ? 5.5 : 6;
  return {
    root,
    head: part("head", 0, 24, 4),
    body: part("body", 0, 18, 0),
    armR: part("armR", -side, 22, -4),
    armL: part("armL", side, 22, -4),
    legR: part("legR", -2, 12, -6),
    legL: part("legL", 2, 12, -6),
  };
}

export function player(name: string): Model {
  const root = new THREE.Group();
  const ground = once("plinth", buildPlinth).clone();
  ground.position.y = -17.2;
  root.add(ground);
  const stand = new THREE.Group();
  stand.position.y = -16;
  root.add(stand);
  let p: ReturnType<typeof person> | null = null;
  let want = "";
  let hop = 1;
  const load = (id: string) => {
    want = id;
    skin(id).then((map) => {
      if (!map || want !== id) return;
      if (p) stand.remove(p.root);
      p = person(map);
      stand.add(p.root);
      hop = 0;
    });
  };
  load(name === "player" ? "MHF_Steve" : name);
  return {
    root,
    size: 45,
    set: (s) => {
      const [id] = s.split("|");
      if (id !== want) load(id);
      else hop = 0;
    },
    animate: (t, _e, dt, look) => {
      if (!p) return;
      hop = Math.min(1, hop + dt * 1.15);
      const up = Math.sin(Math.min(1, hop * 2) * Math.PI);
      const wave = hop > 0.12 && hop < 0.98 ? Math.sin((hop - 0.12) * 1.16 * Math.PI) : 0;
      p.root.position.y = up * 5;
      p.root.rotation.y = (1 - hop) ** 3 * Math.PI * 2;
      p.head.rotation.set(look.y * 0.3 + Math.sin(t * 1.3) * 0.025, look.x * 0.55, 0);
      const sway = Math.sin(t * 1.6) * 0.045;
      p.armR.rotation.set(sway - up * 0.5, 0, -0.06 - Math.abs(sway) * 0.5);
      p.armL.rotation.set(-sway * (1 - wave), 0, 0.06 + Math.abs(sway) * 0.5 + wave * (2.45 + Math.sin(t * 13) * 0.28));
      p.legR.rotation.x = up * 0.5;
      p.legL.rotation.x = -up * 0.5;
    },
  };
}

function floating(root: THREE.Group, keys: boolean) {
  const land = new THREE.Group();
  land.add(once("island", buildIsland).clone());
  const s = smoke(new THREE.Vector3(2, 6.4, -1.5));
  land.add(s.mesh);
  root.add(land);
  const snow = snowfall(keys ? 170 : 90, keys ? 34 : 19, 14, -9);
  root.add(snow.mesh);
  const ring = new THREE.Group();
  root.add(ring);
  const spinners = keys ? Object.keys(KEY_ART).map((id, i, all) => {
    const k = key(id);
    const hold = new THREE.Group();
    k.root.rotation.z = -0.6;
    hold.add(k.root);
    hold.scale.setScalar(0.17);
    hold.traverse((o) => { o.castShadow = false; });
    ring.add(hold);
    return { hold, k, a: (i / all.length) * Math.PI * 2 };
  }) : [];
  return (t: number, dt: number) => {
    s.tick(t);
    snow.tick(t);
    land.position.y = Math.sin(t * 0.8) * 0.18;
    for (const { hold, k, a } of spinners) {
      const w = a + t * 0.28;
      hold.position.set(Math.cos(w) * 9.8, 2.6 + Math.sin(w * 2 + a) * 1.5, Math.sin(w) * 9.8);
      hold.rotation.y = t * 0.9 + a;
      k.animate?.(t, 0, dt, { x: 0, y: 0 });
    }
  };
}

export function island(): Model {
  const root = new THREE.Group();
  const tick = floating(root, false);
  return { root, size: 17.5, animate: (t, _e, dt) => tick(t, dt) };
}

export function hero(): Model {
  const root = new THREE.Group();
  const tick = floating(root, true);
  return { root, size: 22.5, animate: (t, _e, dt) => tick(t, dt) };
}

export function swords(): Model {
  const root = new THREE.Group();
  const one = () => once("sword", () => pixelObject(SWORD, 1.7, 0.15, 0.18)).clone();
  const a = new THREE.Group();
  const b = new THREE.Group();
  a.add(one());
  b.add(one());
  a.position.z = 1.1;
  b.position.z = -1.1;
  root.add(a, b);
  return {
    root,
    size: 21,
    animate: (t, energy) => {
      const k = Math.sin(t * 9) * energy * 0.09 + Math.sin(t * 1.6) * 0.03;
      a.rotation.z = Math.PI / 4 - k;
      b.rotation.z = -Math.PI / 4 + k;
    },
  };
}

export function bed(): Model {
  const root = new THREE.Group();
  const b = buildBed();
  b.position.y = -1.2;
  root.add(b);
  return { root, size: 16 };
}
