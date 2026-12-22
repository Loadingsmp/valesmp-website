import type { Order, Reply } from "@/three/host";
import type { Kind } from "@/three/mount";
import { calm } from "./calm";

type Engine = { apart: boolean; send: (o: Order, move?: Transferable[]) => void };
type Scene = [Kind, string];

const waits = new Map<number, () => void>();
let count = 0;
let made: Promise<Engine> | null = null;

function hear(r: Reply) {
  if (r.op === "boot") return;
  waits.get(r.n)?.();
  waits.delete(r.n);
}

function apart() {
  return new Promise<Engine>((done, fail) => {
    if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || !HTMLCanvasElement.prototype.transferControlToOffscreen) return fail(new Error("old"));
    const w = new Worker(new URL("../three/worker.ts", import.meta.url), { type: "module" });
    const late = setTimeout(() => fail(new Error("late")), 12000);
    w.onerror = () => fail(new Error("worker"));
    w.onmessage = (e: MessageEvent<Reply>) => {
      if (e.data.op !== "boot") return hear(e.data);
      clearTimeout(late);
      if (e.data.ok) return done({ apart: true, send: (o, move = []) => w.postMessage(o, move) });
      w.terminate();
      fail(new Error("webgl"));
    };
    w.postMessage({ op: "boot", quiet: calm() } satisfies Order);
  });
}

async function beside(): Promise<Engine> {
  const { host } = await import("@/three/host");
  let ok = false;
  const act = host((r) => (r.op === "boot" ? (ok = r.ok) : hear(r)));
  act({ op: "boot", quiet: calm() });
  if (!ok) throw new Error("webgl");
  return { apart: false, send: act };
}

export function engine() {
  made ||= apart().catch(beside);
  return made;
}

export const next = () => ++count;
export const when = (n: number, act: () => void) => waits.set(n, act);

export function warm(list: Scene[]) {
  return engine().then((e) => new Promise<void>((done) => {
    const n = next();
    when(n, done);
    e.send({ op: "warm", n, list });
  }));
}
