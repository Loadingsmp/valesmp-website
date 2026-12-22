import * as THREE from "three";
import { calm } from "@/lib/calm";

export type View = {
  canvas: HTMLCanvasElement;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  tick: (dt: number, time: number) => void;
  visible: boolean;
  lively: boolean;
  drawn: boolean;
  fit: () => void;
};

const views = new Set<View>();
let renderer: THREE.WebGLRenderer | null = null;
let env: THREE.Texture | null = null;
let running = false;
let last = 0;
let frame = 0;
let quality = 1;
let slow = 0;
let counted = 0;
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

export function boot() {
  if (renderer) return true;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  } catch {
    return false;
  }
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
  const sun = new THREE.DirectionalLight("#ffffff", 3.4);
  sun.position.set(-2, 3, 11);
  scene.add(sun);
  return scene;
}

function draw(v: View) {
  const w = v.canvas.width;
  const h = v.canvas.height;
  if (!renderer || !w || !h) return;
  if (w > wide || h > high) {
    wide = Math.max(wide, w);
    high = Math.max(high, h);
    renderer.setSize(wide, high, false);
  }
  renderer.setViewport(0, high - h, w, h);
  renderer.setScissor(0, high - h, w, h);
  renderer.setScissorTest(true);
  v.camera.aspect = w / h;
  v.camera.zoom = Math.min(1, w / h);
  v.camera.updateProjectionMatrix();
  renderer.render(v.scene, v.camera);
  const c = v.canvas.getContext("2d")!;
  c.clearRect(0, 0, w, h);
  c.drawImage(renderer.domElement, 0, 0, w, h, 0, 0, w, h);
  v.drawn = true;
}

function judge(gap: number) {
  if (gap > 300) return;
  slow += gap;
  if (++counted < 45) return;
  const mean = slow / counted;
  slow = counted = 0;
  if (mean < 27 || quality <= 0.45) return;
  quality *= 0.8;
  for (const v of views) v.fit();
}

function loop(now: number) {
  judge(now - last);
  const dialog = document.querySelector("[role=dialog]");
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frame++;
  let any = false;
  let i = 0;
  for (const v of views) {
    if (!v.visible) continue;
    any = true;
    if (dialog && v.drawn && !dialog.contains(v.canvas)) continue;
    v.tick(dt, now / 1000);
    if (v.lively || !v.drawn || (frame + i++) % 2 === 0) draw(v);
  }
  if (any && !calm()) requestAnimationFrame(loop);
  else running = false;
}

export function wake() {
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(loop);
}

export function join(v: View) {
  views.add(v);
  const size = v.fit = () => {
    const r = v.canvas.getBoundingClientRect();
    const area = v.canvas.clientWidth * v.canvas.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(1500000 / Math.max(1, area))) * quality;
    const w = Math.round(v.canvas.clientWidth * dpr);
    const h = Math.round(v.canvas.clientHeight * dpr);
    if (r.width && (v.canvas.width !== w || v.canvas.height !== h)) {
      v.canvas.width = w;
      v.canvas.height = h;
      v.drawn = false;
      wake();
    }
  };
  const ro = new ResizeObserver(size);
  ro.observe(v.canvas);
  const io = new IntersectionObserver((seen) => {
    v.visible = seen[seen.length - 1].isIntersecting;
    if (v.visible) wake();
  }, { rootMargin: "80px" });
  io.observe(v.canvas);
  size();
  return () => {
    ro.disconnect();
    io.disconnect();
    views.delete(v);
  };
}
