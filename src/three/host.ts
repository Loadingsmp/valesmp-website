import { assemble, type Handle, type Kind } from "./mount";
import { boot, ready, wake, type Surface } from "./stage";

export type Order =
  | { op: "boot"; quiet: boolean }
  | { op: "warm"; n: number; list: [Kind, string][] }
  | { op: "mount"; n: number; canvas: Surface; kind: Kind; id: string; zoom: number; modal: boolean; lively: boolean; rest: boolean; state?: string }
  | { op: "size"; n: number; wide: number; high: number; density: number }
  | { op: "see" | "lively" | "rest"; n: number; on: boolean }
  | { op: "look"; n: number; x: number; y: number }
  | { op: "set"; n: number; state: string }
  | { op: "spin" | "free"; n: number };
export type Reply = { op: "boot"; ok: boolean } | { op: "drawn" | "warm"; n: number };

type Seat = { hand: Handle | null; wide: number; high: number; density: number; seen: boolean; gone: boolean; later: ((h: Handle) => void)[] };

const pause = () => new Promise((r) => setTimeout(r, 0));

export function host(say: (r: Reply) => void) {
  const seats = new Map<number, Seat>();
  const spare = new Map<string, Promise<Handle>>();
  let line: Promise<unknown> = Promise.resolve();

  const make = (kind: Kind, id: string) => {
    const made = line.then(pause).then(async () => {
      const h = assemble(kind, id);
      await ready(h.view);
      return h;
    });
    line = made.catch(() => undefined);
    return made;
  };
  const take = (kind: Kind, id: string) => {
    const k = `${kind}|${id}`;
    const kept = spare.get(k);
    spare.delete(k);
    return kept || make(kind, id);
  };
  const seat = (n: number) => {
    if (!seats.has(n)) seats.set(n, { hand: null, wide: 0, high: 0, density: 1, seen: false, gone: false, later: [] });
    return seats.get(n)!;
  };
  const tell = (n: number, act: (h: Handle) => void) => {
    const s = seats.get(n);
    if (!s) return;
    if (s.hand) act(s.hand);
    else s.later.push(act);
  };
  const place = (s: Seat, h: Handle) => Object.assign(h.view, { wide: s.wide, high: s.high, density: s.density, visible: s.seen });

  return (o: Order) => {
    if (o.op === "boot") return say({ op: "boot", ok: boot(o.quiet) });
    if (o.op === "warm") {
      const all = o.list.map(([kind, id]) => {
        const k = `${kind}|${id}`;
        if (!spare.has(k)) spare.set(k, make(kind, id));
        return spare.get(k)!.catch(() => undefined);
      });
      Promise.all(all).then(() => say({ op: "warm", n: o.n }));
      return;
    }
    if (o.op === "mount") {
      const s = seat(o.n);
      take(o.kind, o.id).then((h) => {
        if (s.gone) return;
        s.hand = h;
        place(s, h);
        if (o.lively) h.lively(true);
        if (o.state) h.set(o.state);
        h.rest(o.rest);
        s.later.forEach((act) => act(h));
        s.later = [];
        h.show(o.canvas, o.zoom, o.modal, () => say({ op: "drawn", n: o.n }));
      }).catch(() => undefined);
      return;
    }
    const s = seat(o.n);
    if (o.op === "size") {
      Object.assign(s, { wide: o.wide, high: o.high, density: o.density });
      if (s.hand) {
        place(s, s.hand);
        s.hand.view.drawn = false;
        wake();
      }
    } else if (o.op === "see") {
      s.seen = o.on;
      if (s.hand) {
        place(s, s.hand);
        wake();
      }
    } else if (o.op === "free") {
      s.gone = true;
      s.hand?.free();
      seats.delete(o.n);
    } else if (o.op === "lively") tell(o.n, (h) => h.lively(o.on));
    else if (o.op === "rest") tell(o.n, (h) => h.rest(o.on));
    else if (o.op === "look") tell(o.n, (h) => h.look(o.x, o.y));
    else if (o.op === "set") tell(o.n, (h) => h.set(o.state));
    else if (o.op === "spin") tell(o.n, (h) => h.spin());
  };
}
