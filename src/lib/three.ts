type Mod = typeof import("@/three/mount");
let mod: Promise<Mod> | null = null;

export function engine() {
  mod ||= import("@/three/mount");
  return mod;
}
