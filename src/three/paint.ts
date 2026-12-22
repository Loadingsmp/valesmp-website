import * as THREE from "three";

const SKY = [[2.1103, 2.1127, 2.126], [1.8644, 1.8645, 1.8653], [1.3694, 1.3691, 1.3672], [-0.1583, -0.1584, -0.1584], [-0.2123, -0.2123, -0.2122], [1.252, 1.2518, 1.2506], [-0.6329, -0.6327, -0.6319], [-0.2071, -0.2071, -0.2072], [-1.2103, -1.2099, -1.2073]];
const PROBE = "irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );";
const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace(PROBE, "");

export function skylight(power: number) {
  const p = new THREE.LightProbe(new THREE.SphericalHarmonics3().set(SKY.map((c) => new THREE.Vector3(...c))));
  p.intensity = power;
  return p;
}

function plain() {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
export const WHITE = plain();

const mirror = (s: { fragmentShader: string }) => {
  s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_begin>", LIGHTS);
};

export function gloss(metalness: number, roughness: number, clearcoat: number, clearcoatRoughness: number, map: THREE.Texture = WHITE, glow?: string) {
  const m = new THREE.MeshPhysicalMaterial({ metalness, roughness, clearcoat, clearcoatRoughness, map, vertexColors: true });
  if (glow) {
    m.emissive.set(glow);
    m.emissiveIntensity = 0.3;
  }
  m.onBeforeCompile = mirror;
  m.customProgramCacheKey = () => "gloss";
  return m;
}

export const matte = new THREE.MeshLambertMaterial({ vertexColors: true });
export const lamp = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
export const spark = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
export const fabric = (map: THREE.Texture) => new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.3, side: THREE.DoubleSide, emissive: "#ffffff", emissiveIntensity: 0.011 });

export function tinted<G extends THREE.BufferGeometry>(g: G, tone = "#ffffff", power = 1) {
  const n = g.attributes.position.count;
  const c = new THREE.Color(tone).multiplyScalar(power);
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g;
}

export function crowd(n: number, size: number, tones: string[] = ["#ffffff"]) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), spark, n);
  mesh.frustumCulled = false;
  const list = tones.map((t) => new THREE.Color(t));
  for (let i = 0; i < n; i++) mesh.setColorAt(i, list[i % list.length]);
  return mesh;
}
