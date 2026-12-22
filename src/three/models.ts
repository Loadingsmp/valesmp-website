import * as THREE from "three";
import { boxes, headGeometry, pixelObject } from "./geometry";
import { KEY_ART, SWORD } from "./masks";
import { buildBed, buildEternal, buildIsland, buildLanding, buildPremium, buildUltimate, buildVale, smoke, snowfall } from "./world";
import { STEVE, skinUrl } from "@/lib/skin";

export type Look = { x: number; y: number };
export type Model = {
  root: THREE.Object3D;
  size: number;
  free?: boolean;
  animate?: (time: number, energy: number, dt: number, look: Look) => void;
  set?: (state: string) => void;
  fresh?: () => void;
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

const loader = new THREE.TextureLoader();

async function fetchSkin(head: string) {
  for (let i = 0; i < 4; i++) {
    try {
      const t = await loader.loadAsync(skinUrl(head, i));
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
    lean.scale.setScalar(Math.min(1, 21.2 / k.size));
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

function cloak(map: THREE.Texture) {
  const g = limb(0, 0, 10, 16, 1, 0);
  const s = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < s.count; i++) s.setY(i, 1 - (1 - s.getY(i)) * 2);
  const cloth = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.9, transparent: true, alphaTest: 0.3 }));
  cloth.rotation.y = Math.PI;
  cloth.position.set(0, -8, -0.5);
  cloth.castShadow = true;
  const hold = new THREE.Group();
  hold.position.set(0, 24, -2.1);
  hold.add(cloth);
  return hold;
}

type Body = ReturnType<typeof person> & { cape: THREE.Group | null };

function wearer(stand: THREE.Object3D, onto: () => void) {
  let want = "";
  const out = {
    body: null as Body | null,
    load: (head: string, cape: string) => {
      const id = `${head}|${cape}`;
      if (want === id) return;
      want = id;
      Promise.all([skin(head || STEVE).then((m) => m || skin(STEVE)), cape ? skin(cape) : null]).then(([map, cloth]) => {
        if (!map || want !== id) return;
        if (out.body) stand.remove(out.body.root);
        const made = person(map);
        const c = cloth ? cloak(cloth) : null;
        if (c) made.root.add(c);
        out.body = { ...made, cape: c };
        stand.add(made.root);
        onto();
      });
    },
  };
  return out;
}

const PODIUM: Record<string, () => THREE.Mesh> = { premium: buildPremium, ultimate: buildUltimate, eternal: buildEternal, vale: buildVale };
const DUST: Record<string, string[]> = {
  premium: ["#ffffff", "#a9f6ff", "#45d8ea"], ultimate: ["#ffd24a", "#ff8a1c", "#ff5a1c"], eternal: ["#ffffff", "#ded6ff", "#a797ff"], vale: ["#f4ffd9", "#c9ff5a", "#ffcf3a"],
};

function dust(colours: string[], n: number, rise: number, size: number) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), n);
  mesh.frustumCulled = false;
  for (let i = 0; i < n; i++) mesh.setColorAt(i, new THREE.Color(colours[i % colours.length]));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const at = new THREE.Vector3();
  const s = new THREE.Vector3();
  return {
    mesh,
    tick: (t: number) => {
      for (let i = 0; i < n; i++) {
        const k = (t * rise * (0.7 + (i % 5) * 0.14) + i * 0.381) % 1;
        const a = i * 2.4 + t * 0.22;
        const r = 9.5 + ((i * 7) % 6) * 1.1;
        s.setScalar(Math.max(0.001, Math.sin(k * Math.PI)) * size * (0.6 + (i % 3) * 0.3));
        at.set(Math.cos(a) * r, k * 40 - 2, Math.sin(a) * r);
        m.compose(at, q.setFromEuler(e.set(k * 5 + i, k * 4, 0)), s);
        mesh.setMatrixAt(i, m);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

function blade(raised: boolean) {
  const s = once("sword", () => pixelObject(SWORD, 2.4, 0.35, 0.2)).clone();
  s.position.y = 7;
  const edge = new THREE.Group();
  edge.rotation.y = raised ? 0.35 : Math.PI / 2;
  edge.add(s);
  const hold = new THREE.Group();
  hold.add(edge);
  hold.scale.setScalar(0.92);
  hold.rotation.x = raised ? Math.PI - 0.18 : Math.PI / 2;
  hold.position.set(0, -9.6, 0.4);
  return hold;
}

export function ranker(rank: string): Model {
  const root = new THREE.Group();
  const ground = once(`podium-${rank}`, PODIUM[rank]).clone();
  ground.position.y = -17.4;
  root.add(ground);
  const stand = new THREE.Group();
  stand.position.y = -16.4;
  root.add(stand);
  const air = dust(DUST[rank], 26, rank === "ultimate" ? 0.2 : 0.09, rank === "ultimate" ? 0.8 : 1);
  air.mesh.position.y = -16;
  root.add(air.mesh);
  let hop = 1;
  let chosen = false;
  const armed = rank === "ultimate" || rank === "vale";
  const w = wearer(stand, () => {
    hop = chosen ? 0 : 1;
    if (armed) w.body!.armR.add(blade(rank === "vale"));
    model.fresh?.();
  });
  w.load(STEVE, "");
  const model: Model = {
    root,
    size: 47,
    set: (s) => {
      const [head, cape, on] = s.split("|");
      w.load(head, cape);
      const pick = on === "1";
      if (pick && !chosen) hop = 0;
      chosen = pick;
    },
    animate: (t, _e, dt, look) => {
      air.tick(t);
      const p = w.body;
      if (!p) return;
      hop = Math.min(1, hop + dt * (chosen ? 1.1 : 4));
      const up = Math.sin(Math.min(1, hop * 1.8) * Math.PI);
      const sway = Math.sin(t * 1.6) * 0.045;
      const air2 = rank === "eternal" ? 3.6 + Math.sin(t * 1.3) * 1.1 : 0;
      p.root.position.y = up * 4 + air2;
      p.root.rotation.y = (1 - hop) ** 3 * Math.PI * 2;
      p.head.rotation.set(look.y * 0.3 + Math.sin(t * 1.3) * 0.025, look.x * 0.5, 0);
      p.legR.rotation.x = up * 0.5;
      p.legL.rotation.x = -up * 0.5;
      p.legR.rotation.z = p.legL.rotation.z = 0;
      p.armR.rotation.set(sway - up * 0.5, 0, -0.07);
      p.armL.rotation.set(-sway - up * 0.4, 0, 0.07);
      if (rank === "premium") {
        const wave = Math.max(0, Math.sin(((t % 6) / 6) * Math.PI * 2.4 - 0.3)) * (t % 6 < 2.8 ? 1 : 0);
        p.armL.rotation.set(0, 0, 0.07 + wave * (2.4 + Math.sin(t * 12) * 0.25));
      } else if (rank === "ultimate") {
        p.armR.rotation.set(-0.75 + sway - up * 0.5, 0.18, -0.1);
        p.legR.rotation.z = -0.07;
        p.legL.rotation.z = 0.07;
      } else if (rank === "eternal") {
        p.armR.rotation.set(-0.35 + sway, 0, -0.62 + sway);
        p.armL.rotation.set(-0.35 - sway, 0, 0.62 - sway);
        p.legR.rotation.set(0.22 + sway * 2, 0, -0.05);
        p.legL.rotation.set(-0.12 - sway * 2, 0, 0.05);
      } else {
        p.armR.rotation.set(-2.7 + sway - up * 0.2, 0, -0.32);
        p.legR.rotation.z = -0.08;
        p.legL.rotation.z = 0.08;
      }
      if (p.cape) p.cape.rotation.x = 0.16 + Math.abs(sway) * 1.4 + up * 0.6 + (rank === "eternal" ? 0.14 : 0);
    },
  };
  return model;
}

export function player(): Model {
  const root = new THREE.Group();
  const ground = once("landing", buildLanding).clone();
  ground.position.y = -17.2;
  root.add(ground);
  const stand = new THREE.Group();
  stand.position.y = -15.8;
  root.add(stand);
  const flakes = snowfall(60, 44, 30, -16);
  flakes.mesh.scale.setScalar(1);
  root.add(flakes.mesh);
  let hop = 1;
  const w = wearer(stand, () => {
    hop = 0;
    model.fresh?.();
  });
  w.load(STEVE, "");
  const model: Model = {
    root,
    size: 45,
    set: (s) => {
      const [head, cape] = s.split("|");
      w.load(head, cape);
      hop = Math.min(hop, hop > 0.9 ? 0 : hop);
    },
    animate: (t, _e, dt, look) => {
      flakes.tick(t);
      const p = w.body;
      if (!p) return;
      hop = Math.min(1, hop + dt * 1.15);
      const up = Math.sin(Math.min(1, hop * 2) * Math.PI);
      const wave = hop > 0.12 && hop < 0.98 ? Math.sin((hop - 0.12) * 1.16 * Math.PI) : 0;
      stride(p, t, up, look);
      p.root.rotation.y = (1 - hop) ** 3 * Math.PI * 2;
      p.armL.rotation.z = 0.08 + wave * (2.45 + Math.sin(t * 13) * 0.28);
    },
  };
  return model;
}

function stride(p: Body, t: number, up: number, look: Look) {
  const sway = Math.sin(t * 1.6) * 0.045;
  p.root.position.y = up * 5;
  p.head.rotation.set(look.y * 0.3 + Math.sin(t * 1.3) * 0.025, look.x * 0.55, 0);
  p.armR.rotation.set(sway - up * 0.5, 0, -0.06 - Math.abs(sway) * 0.5);
  p.armL.rotation.set(-sway, 0, 0.08);
  p.legR.rotation.x = up * 0.5;
  p.legL.rotation.x = -up * 0.5;
  if (p.cape) p.cape.rotation.x = 0.14 + Math.abs(sway) * 1.4 + up * 0.55;
}

const DROP = 3.4;
const PANDA = "d5c3d618a70cc062e2edfaed15173e2a32ab6d773cf6050452e1b97fc66fb388";

export function arrive(): Model {
  const root = new THREE.Group();
  const ground = once("landing", buildLanding).clone();
  ground.position.y = -17.2;
  root.add(ground);
  const stand = new THREE.Group();
  stand.position.y = -15.8;
  root.add(stand);
  const flakes = snowfall(70, 50, 34, -16);
  root.add(flakes.mesh);
  const w = wearer(stand, () => model.fresh?.());
  w.load(STEVE, "");
  const gifts = [...["vale", "sapphire", "blossom", "spawner"].map((id) => {
    const k = key(id).root;
    k.scale.setScalar(0.62);
    k.rotation.z = -0.62;
    return k;
  }), (() => {
    const s = spawner(PANDA).root;
    s.scale.setScalar(0.62);
    return s;
  })()].map((o) => {
    const hold = new THREE.Group();
    hold.add(o);
    root.add(hold);
    return hold;
  });
  const n = 30;
  const burst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), n);
  burst.frustumCulled = false;
  for (let i = 0; i < n; i++) burst.setColorAt(i, new THREE.Color(["#ffd84a", "#ffffff", "#5ee04a"][i % 3]));
  root.add(burst);
  const m = new THREE.Matrix4();
  const model: Model = {
    root,
    size: 50,
    set: (s) => {
      const [head, cape] = s.split("|");
      w.load(head, cape);
    },
    animate: (t, _e, _dt, look) => {
      flakes.tick(t);
      const turn = Math.floor(t / DROP);
      const k = (t % DROP) / DROP;
      const fall = Math.min(1, k / 0.42);
      const held = k > 0.42 && k < 0.82;
      const gone = Math.max(0, (k - 0.82) / 0.1);
      const y = 40 - fall * fall * 19.5 + (held ? Math.sin((k - 0.42) * 26) * Math.exp(-(k - 0.42) * 16) * 2.4 : 0) - gone * 10;
      gifts.forEach((g, i) => {
        g.visible = i === turn % gifts.length && gone < 1;
        g.position.set(0, y, 1.5);
        g.rotation.y = t * 2.2;
        g.scale.setScalar(Math.max(0.01, 1 - gone));
      });
      const b = (k - 0.86) / 0.14;
      for (let i = 0; i < n; i++) {
        const a = i * 2.4;
        const far = b > 0 ? (4 + (i % 4) * 3) * Math.sqrt(b) * 1.6 : 0;
        const s = b > 0 ? (1 - b) * 1.3 : 0.001;
        m.makeScale(s, s, s).setPosition(Math.cos(a) * far, 4 + Math.sin(i * 1.7) * far * 0.8, Math.sin(a) * far * 0.6 + 3);
        burst.setMatrixAt(i, m);
      }
      burst.instanceMatrix.needsUpdate = true;
      const p = w.body;
      if (!p) return;
      const reach = Math.min(1, k / 0.16) * (1 - Math.min(1, gone));
      stride(p, t, b > 0 ? Math.sin(b * Math.PI) * 0.9 : 0, look);
      p.head.rotation.x += -0.42 * reach;
      const lift = -2.85 * reach * reach * (3 - 2 * reach);
      p.armR.rotation.set(lift, 0, -0.06 + reach * 0.16);
      p.armL.rotation.set(lift, 0, 0.06 - reach * 0.16);
    },
  };
  return model;
}

function floating(root: THREE.Group, keys: boolean, ready: () => void) {
  const land = new THREE.Group();
  land.add(once("island", buildIsland).clone());
  const s = smoke(new THREE.Vector3(2, 6.4, -1.5));
  land.add(s.mesh);
  root.add(land);
  const snow = snowfall(keys ? 170 : 90, keys ? 34 : 19, 14, -9);
  root.add(snow.mesh);
  const guest = new THREE.Group();
  guest.position.set(1.35, 0.42, 4.1);
  guest.rotation.y = 0.5;
  guest.scale.setScalar(0.1);
  land.add(guest);
  const w = wearer(guest, () => ready());
  let hop = 0;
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
  const set = (state: string) => {
    const [head, cape, name] = state.split("|");
    guest.visible = Boolean(name);
    if (name) w.load(head, cape);
  };
  const tick = (t: number, dt: number, look: Look) => {
    s.tick(t);
    snow.tick(t);
    land.position.y = Math.sin(t * 0.8) * 0.18;
    if (w.body && guest.visible) {
      hop = (hop + dt / 5.5) % 1;
      const up = hop < 0.12 ? Math.sin((hop / 0.12) * Math.PI) : 0;
      const wave = hop > 0.14 && hop < 0.5 ? Math.sin(((hop - 0.14) / 0.36) * Math.PI) : 0;
      stride(w.body, t, up, look);
      w.body.armL.rotation.z = 0.08 + Math.min(1, wave * 1.8) * (2.45 + Math.sin(t * 12) * 0.28);
    }
    for (const { hold, k, a } of spinners) {
      const o = a + t * 0.28;
      hold.position.set(Math.cos(o) * 9.8, 2.6 + Math.sin(o * 2 + a) * 1.5, Math.sin(o) * 9.8);
      hold.rotation.y = t * 0.9 + a;
      k.animate?.(t, 0, dt, { x: 0, y: 0 });
    }
  };
  return { tick, set };
}

function world(size: number, keys: boolean): Model {
  const root = new THREE.Group();
  const f = floating(root, keys, () => model.fresh?.());
  const model: Model = { root, size, set: f.set, animate: (t, _e, dt, look) => f.tick(t, dt, look) };
  return model;
}

export const island = () => world(17.5, false);
export const hero = () => world(22.5, true);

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
