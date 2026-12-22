import * as THREE from "three";
import { join, makeScene, part, wake, type Surface, type View } from "./stage";
import { arrive, bed, hero, island, key, player, ranker, show, spawner, swords, type Model } from "./models";

export type Kind = "key" | "spawner" | "stage" | "show" | "player" | "rank" | "arrive" | "island" | "hero" | "swords" | "bed";
export type Handle = {
  view: View;
  show: (canvas: Surface, zoom: number, modal: boolean, onDraw: () => void) => void;
  lively: (on: boolean) => void;
  look: (x: number, y: number) => void;
  spin: () => void;
  set: (state: string) => void;
  rest: (on: boolean) => void;
  free: () => void;
};

const POSE: Record<Kind, [number, number, number]> = {
  key: [0.42, -0.62, -0.62],
  spawner: [0.42, -0.7, 0],
  stage: [0.36, -0.62, 0],
  show: [0.32, -0.5, 0],
  player: [0.14, 0.42, 0],
  rank: [0.16, 0.44, 0],
  arrive: [0.12, 0.36, 0],
  island: [0.5, -0.62, 0],
  hero: [0.42, -0.62, 0],
  swords: [0.1, -0.35, 0],
  bed: [0.5, -0.8, 0],
};

export function assemble(kind: Kind, id: string): Handle {
  const makers: Record<Kind, () => Model> = {
    key: () => key(id), spawner: () => spawner(id), stage: () => spawner(id, true), show: () => show(id), player, rank: () => ranker(id), arrive, island, hero, swords, bed,
  };
  const made = makers[kind]();
  const scene = makeScene();
  const [rx, ry, rz] = POSE[kind];
  const tilt = new THREE.Group();
  const turn = new THREE.Group();
  const lean = new THREE.Group();
  lean.rotation.z = rz;
  lean.add(made.root);
  turn.add(lean);
  tilt.add(turn);
  scene.add(tilt);
  const sun = scene.children.find((c) => c instanceof THREE.DirectionalLight) as THREE.DirectionalLight;
  if (kind === "key" || kind === "spawner") {
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(16);
    sun.shadow.autoUpdate = false;
    scene.traverse((o) => { o.receiveShadow = false; });
  } else {
    const r = made.size * 0.72;
    const world = kind === "island" || kind === "hero" || kind === "bed";
    sun.position.set(-0.55, world ? 1.05 : 0.8, world ? 0.8 : 1.3).multiplyScalar(r * 2);
    sun.intensity = 3;
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(world ? 2048 : 1024);
    sun.shadow.normalBias = r * 0.004;
    sun.shadow.bias = -0.0006;
    sun.shadow.radius = 5;
    const c = sun.shadow.camera;
    c.left = c.bottom = -r;
    c.right = c.top = r;
    c.far = r * 6;
    if (world) {
      turn.rotation.y = ry;
      tilt.rotation.x = rx;
      scene.updateMatrixWorld(true);
      turn.attach(sun);
      turn.add(sun.target);
      sun.shadow.autoUpdate = false;
      sun.shadow.needsUpdate = true;
    }
    if (kind === "island" || kind === "hero") made.root.position.y = -1.6;
  }
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 300);
  const far = (made.size * 1.12) / 2 / Math.tan((12 * Math.PI) / 180);
  camera.position.z = far;
  let energy = 0;
  let goal = 0;
  let lx = 0;
  let ly = 0;
  let cx = 0;
  let cy = 0;
  let extra = 0;
  let push = 0;
  const shift = (kind.length * 1.7) % 6;
  const human = kind === "player" || kind === "rank" || kind === "arrive";
  const calmSway = human ? 0.04 : 0.16;
  const follow = human ? 0.22 : kind === "hero" ? 0.32 : 0.7;
  const view: View = {
    canvas: null, pen: null, scene, camera, onDraw: () => undefined, wide: 0, high: 0, density: 1, visible: false, modal: false, drawn: false, at: 0, until: Infinity,
    tick: (dt, t) => {
      const ease = 1 - Math.exp(-dt * 7);
      energy += (goal - energy) * ease;
      cx += (lx - cx) * ease;
      cy += (ly - cy) * ease;
      push *= Math.exp(-dt * 2.4);
      extra += push * dt;
      const rest = Math.round(extra / (Math.PI * 2)) * Math.PI * 2;
      if (Math.abs(push) < 1.2) extra += (rest - extra) * ease * 0.6;
      tilt.rotation.x = rx + cy * follow * 0.6;
      turn.rotation.y = ry + Math.sin(t * 0.7 + shift) * calmSway + cx * follow + extra;
      if (!human) tilt.position.y = Math.sin(t * 1.1 + shift) * made.size * 0.012;
      const s = human || kind === "hero" ? 1 : 1 + energy * 0.06;
      tilt.scale.setScalar(s);
      made.animate?.(t, energy, dt, { x: cx, y: cy });
    },
  };
  let still = false;
  const stir = () => {
    view.until = still ? performance.now() + 1600 : Infinity;
    wake();
  };
  made.fresh = () => {
    scene.traverse((o) => {
      if (o instanceof THREE.DirectionalLight && o.castShadow) o.shadow.needsUpdate = true;
    });
    stir();
  };
  return {
    view,
    show: (canvas, zoom, modal, onDraw) => {
      camera.position.z = far / zoom;
      Object.assign(view, { canvas, modal, onDraw });
      join(view);
    },
    lively: (on) => {
      goal = on ? 1 : 0;
      if (!on) lx = ly = 0;
    },
    look: (x, y) => {
      lx = x;
      ly = y;
    },
    spin: () => {
      push = 15;
      wake();
    },
    set: (state) => {
      made.set?.(state);
      stir();
    },
    rest: (on) => {
      still = on;
      stir();
    },
    free: () => part(view),
  };
}
