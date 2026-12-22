import * as THREE from "three";
import { boot, join, makeScene, wake, type View } from "./stage";
import { bed, island, key, spawner, swords, type Model } from "./models";

export type Kind = "key" | "spawner" | "island" | "swords" | "bed";
export type Handle = { lively: (on: boolean) => void; look: (x: number, y: number) => void; spin: () => void; free: () => void };

const POSE: Record<Kind, [number, number, number]> = {
  key: [0.42, -0.62, -0.62],
  spawner: [0.42, -0.7, 0],
  island: [0.42, -0.72, 0],
  swords: [0.1, -0.35, 0],
  bed: [0.5, -0.8, 0],
};

export function prepare() {
  return boot();
}

export function mount(canvas: HTMLCanvasElement, kind: Kind, id: string, pose?: [number, number, number], zoom = 1): Handle | null {
  if (!boot()) return null;
  const made: Model = kind === "key" ? key(id) : kind === "spawner" ? spawner(id) : kind === "island" ? island() : kind === "swords" ? swords() : bed();
  const scene = makeScene();
  const [rx, ry, rz] = pose || POSE[kind];
  const tilt = new THREE.Group();
  const turn = new THREE.Group();
  const lean = new THREE.Group();
  lean.rotation.z = rz;
  lean.add(made.root);
  turn.add(lean);
  tilt.add(turn);
  scene.add(tilt);
  if (kind === "island" || kind === "bed") {
    const sun = scene.children.find((c) => c instanceof THREE.DirectionalLight) as THREE.DirectionalLight;
    sun.position.set(-9, 18, 11);
    sun.intensity = 3;
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.05;
    const c = sun.shadow.camera;
    c.left = c.bottom = -13;
    c.right = c.top = 13;
    c.far = 50;
    if (kind === "island") made.root.position.y = -2.6;
  }
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 300);
  camera.position.z = (made.size * 1.12) / 2 / Math.tan((12 * Math.PI) / 180) / zoom;
  let energy = 0;
  let goal = 0;
  let lx = 0;
  let ly = 0;
  let cx = 0;
  let cy = 0;
  let extra = 0;
  let push = 0;
  const shift = (id.length * 1.7) % 6;
  const view: View = {
    canvas, scene, camera, visible: false, lively: false, drawn: false,
    tick: (dt, t) => {
      const ease = 1 - Math.exp(-dt * 7);
      energy += (goal - energy) * ease;
      cx += (lx - cx) * ease;
      cy += (ly - cy) * ease;
      push *= Math.exp(-dt * 2.4);
      extra += push * dt;
      const rest = Math.round(extra / (Math.PI * 2)) * Math.PI * 2;
      if (Math.abs(push) < 1.2) extra += (rest - extra) * ease * 0.6;
      tilt.rotation.x = rx + cy * 0.45;
      turn.rotation.y = ry + Math.sin(t * 0.7 + shift) * 0.16 + cx * 0.7 + extra;
      tilt.position.y = Math.sin(t * 1.1 + shift) * made.size * 0.012;
      const s = 1 + energy * 0.07;
      tilt.scale.setScalar(s);
      made.animate?.(t, energy);
    },
  };
  const leave = join(view);
  wake();
  return {
    lively: (on) => {
      goal = on ? 1 : 0;
      view.lively = on;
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
    free: leave,
  };
}
