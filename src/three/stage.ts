import * as THREE from "three";
import { skylight } from "./paint";

export type Surface = HTMLCanvasElement | OffscreenCanvas;
type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type View = {
  canvas: Surface | null;
  pen: Pen | null;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  tick: (dt: number, time: number) => void;
  onDraw: () => void;
  wide: number;
  high: number;
  density: number;
  visible: boolean;
  modal: boolean;
  drawn: boolean;
  at: number;
  until: number;
};

const STEPS = [1, 0.8];
const FASTEST = 11.5;
const MOST = 1150000;
const views = new Set<View>();
let renderer: THREE.WebGLRenderer | null = null;
let env: THREE.Texture | null = null;
let still = false;
let running = false;
let last = 0;
let woke = 0;
let step = 0;
let half = false;
let odd = false;
let gaps: number[] = [];
let wide = 0;
let high = 0;

function studio(r: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color("#25262b");
  const panel = (x: number, y: number, z: number, w: number, h: number, power: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panel(0, 8, 2, 9, 5, 7);
  panel(-8, 3, 5, 3, 9, 5);
  panel(8, 1, 3, 2, 8, 3);
  panel(1, 1.5, 9, 9, 6, 2.2);
  panel(0, -8, 0, 10, 10, 0.35);
  const p = new THREE.PMREMGenerator(r);
  const t = p.fromScene(s, 0.02).texture;
  p.dispose();
  return t;
}

export function board(w: number, h: number): Surface {
  if (typeof document === "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

export function boot(quiet: boolean) {
  still = quiet;
  if (renderer) return true;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: board(16, 16), alpha: true, antialias: true, powerPreference: "high-performance" });
  } catch {
    return false;
  }
  renderer.debug.checkShaderErrors = false;
  renderer.setPixelRatio(1);
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  env = studio(renderer);
  return true;
}

export function makeScene() {
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 1.15;
  scene.add(skylight(1.15));
  const sun = new THREE.DirectionalLight("#ffffff", 3.4);
  sun.position.set(-2, 3, 11);
  scene.add(sun);
  return scene;
}

function render(v: View, w: number, h: number) {
  if (w > wide || h > high) {
    wide = Math.max(wide, w);
    high = Math.max(high, h);
    renderer!.setSize(wide, high, false);
  }
  renderer!.setViewport(0, high - h, w, h);
  renderer!.setScissor(0, high - h, w, h);
  renderer!.setScissorTest(true);
  v.camera.aspect = w / h;
  v.camera.zoom = Math.min(1, w / h);
  v.camera.updateProjectionMatrix();
  renderer!.render(v.scene, v.camera);
}

function fit(v: View) {
  if (!v.canvas || !v.wide || !v.high) return false;
  const scale = Math.min(v.density, Math.sqrt(MOST / (v.wide * v.high))) * STEPS[step];
  const w = Math.max(1, Math.round(v.wide * scale));
  const h = Math.max(1, Math.round(v.high * scale));
  if (v.canvas.width !== w || v.canvas.height !== h) {
    v.canvas.width = w;
    v.canvas.height = h;
  }
  return true;
}

function draw(v: View) {
  if (!renderer || !fit(v)) return;
  const { width: w, height: h } = v.canvas!;
  render(v, w, h);
  v.pen ||= v.canvas!.getContext("2d") as Pen;
  v.pen.globalCompositeOperation = "copy";
  v.pen.drawImage(renderer.domElement, 0, 0, w, h, 0, 0, w, h);
  if (v.drawn) return;
  v.drawn = true;
  v.onDraw();
}

export async function ready(v: View) {
  await renderer!.compileAsync(v.scene, v.camera);
  v.tick(0.016, 1);
  render(v, 48, 48);
}

function judge(gap: number, now: number) {
  if (now - woke < 1200 || gap > 200) return;
  gaps.push(gap);
  if (gaps.length < 45) return;
  const slow = gaps.sort((x, y) => x - y)[27] > 21;
  gaps = [];
  if (!slow) return;
  if (step < STEPS.length - 1) step++;
  else half = true;
  woke = now - 700;
}

function loop(now: number) {
  judge(now - last, now);
  last = now;
  odd = !odd;
  const front = [...views].some((v) => v.modal && v.visible);
  let any = false;
  for (const v of views) {
    if (!v.visible || (v.drawn && now > v.until)) continue;
    if (front && v.drawn && !v.modal) continue;
    any = true;
    if (v.drawn && (now - v.at < FASTEST || (half && odd))) continue;
    v.tick(Math.min(0.06, (now - v.at) / 1000), now / 1000);
    v.at = now;
    draw(v);
  }
  if (any && !still) requestAnimationFrame(loop);
  else running = false;
}

export function wake() {
  if (running) return;
  running = true;
  last = woke = performance.now();
  gaps = [];
  requestAnimationFrame(loop);
}

export function join(v: View) {
  views.add(v);
  wake();
}

export function part(v: View) {
  views.delete(v);
  wake();
}
