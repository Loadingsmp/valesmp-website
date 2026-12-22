type Rgb = [number, number, number];
export type Tone = "snow" | "dirt" | "stone" | "log" | "pine" | "cap" | "tip" | "gift";
export type Block = { x: number; y: number; z: number; tone: Tone };

export const TILE = 16;
const hash = (a: number, b: number, c: number) => Math.abs(Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453) % 1;
const rgb = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;

const TOP: Record<Tone, string[]> = {
  snow: ["#ffffff", "#ffffff", "#f1f6ff", "#e4edfd"],
  dirt: ["#a9714a", "#9c6540"],
  stone: ["#a3abb8", "#959eac"],
  log: ["#c79a63", "#b98b55"],
  pine: ["#3db267", "#34a45d", "#2c9653"],
  cap: ["#ffffff", "#f1f6ff", "#3db267", "#34a45d"],
  tip: ["#ffffff", "#ffffff", "#eef4ff"],
  gift: ["#ff5257", "#ff5257"],
};
const SIDE: Record<Tone, string[]> = {
  snow: ["#a56c45", "#98613c", "#b1784e", "#8c5735"],
  dirt: ["#a56c45", "#98613c", "#b1784e", "#8c5735"],
  stone: ["#8d95a3", "#818997", "#9aa2af", "#747c8a"],
  log: ["#7d5230", "#704727", "#8a5c38"],
  pine: ["#2a9152", "#238548", "#1d783f", "#33a05d"],
  cap: ["#2a9152", "#238548", "#1d783f", "#33a05d"],
  tip: ["#2a9152", "#238548", "#1d783f", "#33a05d"],
  gift: ["#e5343b", "#e5343b"],
};
const RIBBON = { top: "#ffe07a", side: "#ffc62b" };

export function sprite(tone: Tone, seed: number) {
  const c = document.createElement("canvas");
  c.width = c.height = TILE;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(TILE, TILE);
  const put = (x: number, y: number, hex: string, dim: number) => {
    const [r, g, b] = rgb(hex);
    img.data.set([r * dim, g * dim, b * dim, 255], (y * TILE + x) * 4);
  };
  for (let x = 0; x < TILE; x++) {
    const out = x < 8 ? x : 15 - x;
    const rise = Math.floor(out / 2);
    const upper = 3 - rise;
    const lower = 4 + rise;
    const left = x < 8;
    for (let y = upper; y <= lower; y++) {
      const u = Math.floor((x - 7.5 + (y - 3.5) * 2) / 2);
      const v = Math.floor(((y - 3.5) * 2 - (x - 7.5)) / 2);
      const tones = TOP[tone];
      const ribbon = tone === "gift" && (Math.abs((x - 7.5) / 8 + (y - 3.5) / 4) < 0.24 || Math.abs((y - 3.5) / 4 - (x - 7.5) / 8) < 0.24);
      put(x, y, ribbon ? RIBBON.top : tones[Math.floor(hash(u >> 1, v >> 1, seed) * tones.length)], 1);
    }
    for (let k = 0; k < 8; k++) {
      const y = lower + 1 + k;
      if (y > 15) continue;
      const dim = left ? 1 : 0.76;
      const drip = tone === "snow" || tone === "tip" ? 2 + Math.floor(hash(x >> 1, left ? 1 : 2, seed) * 2.4) : 0;
      if (k < drip) {
        put(x, y, left ? "#e9f0fd" : "#bccbe8", 1);
        continue;
      }
      if (tone === "snow" && k === drip) {
        put(x, y, "#5fbd43", dim);
        continue;
      }
      if (tone === "gift") {
        const mid = left ? x >= 3 && x <= 4 : x >= 11 && x <= 12;
        put(x, y, mid ? RIBBON.side : k < 2 ? "#ff5257" : SIDE.gift[0], dim);
        continue;
      }
      const tones = SIDE[tone];
      const wide = tone === "log" ? x : x >> 1;
      const tall = tone === "log" ? 0 : k >> 1;
      put(x, y, tones[Math.floor(hash(wide, tall, seed + (left ? 0 : 5)) * tones.length)], dim);
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export const PLAN: Block[] = (() => {
  const list: Block[] = [];
  const near = (a: Block, b: Block) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z) || Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x);
  const layer = (y: number, tone: Tone, keep: (x: number, z: number) => boolean) => {
    const cells: Block[] = [];
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (keep(x, z)) cells.push({ x, y, z, tone });
    list.push(...cells.sort(near));
  };
  layer(-3, "stone", (x, z) => !x && !z);
  layer(-2, "stone", (x, z) => Math.abs(x) + Math.abs(z) < 2);
  layer(-1, "dirt", (x, z) => Math.abs(x) + Math.abs(z) < 3);
  layer(0, "snow", (x, z) => Math.abs(x) + Math.abs(z) < 4);
  const [tx, tz] = [-1, 0];
  list.push({ x: tx, y: 1, z: tz, tone: "log" });
  for (const y of [2, 3]) for (const [x, z] of y === 2 ? [[0, 0], [-1, 0], [0, -1], [1, 0], [0, 1]] : [[0, 0]]) list.push({ x: tx + x, y, z: tz + z, tone: x || z ? "cap" : "pine" });
  list.push({ x: tx, y: 4, z: tz, tone: "tip" }, { x: 2, y: 1, z: 1, tone: "gift" });
  return list;
})();
