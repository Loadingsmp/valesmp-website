import { useEffect, useRef, type RefObject } from "react";
import type { Handle, Kind } from "@/three/mount";
import { engine } from "@/lib/three";

type Props = {
  kind: Kind;
  id?: string;
  className?: string;
  pose?: [number, number, number];
  zoom?: number;
  area?: RefObject<HTMLElement>;
  spin?: number;
  follow?: boolean;
  state?: string;
  rest?: boolean;
};

let line: Promise<unknown> = Promise.resolve();

function turn(job: () => void) {
  line = line.then(() => new Promise<void>((next) => {
    job();
    setTimeout(next, 30);
  })).catch(() => undefined);
}

export default function Object3D({ kind, id = kind, className = "", pose, zoom, area, spin = 0, follow = false, state, rest = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const handle = useRef<Handle | null>(null);

  const latest = useRef(state);
  latest.current = state;
  const still = useRef(rest);
  still.current = rest;

  useEffect(() => {
    let alive = true;
    const el = ref.current!;
    const zone: HTMLElement | Window = follow ? window : area?.current || el;
    const box = area?.current || el;
    const move = (e: Event) => {
      const p = e as PointerEvent;
      if (p.pointerType === "touch") return;
      const r = follow ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : box.getBoundingClientRect();
      handle.current?.look(((p.clientX - r.left) / r.width - 0.5) * 2, ((p.clientY - r.top) / r.height - 0.5) * 2);
    };
    const enter = () => handle.current?.lively(true);
    const leave = () => handle.current?.lively(false);
    const build = () => engine().then((m) => turn(() => {
      if (!alive) return;
      handle.current = m.mount(el, kind, id, pose, zoom);
      if (follow) handle.current?.lively(true);
      if (latest.current) handle.current?.set(latest.current);
      handle.current?.rest(still.current);
    })).catch(() => undefined);
    const near = new IntersectionObserver((seen) => {
      if (!seen.some((e) => e.isIntersecting)) return;
      near.disconnect();
      build();
    }, { rootMargin: "600px 200px" });
    const spot = el.getBoundingClientRect();
    if (spot.top < innerHeight + 600 && spot.bottom > -600) build();
    else near.observe(el);
    zone.addEventListener("pointermove", move);
    if (!follow) {
      zone.addEventListener("pointerenter", enter);
      zone.addEventListener("pointerleave", leave);
    }
    return () => {
      alive = false;
      near.disconnect();
      zone.removeEventListener("pointermove", move);
      zone.removeEventListener("pointerenter", enter);
      zone.removeEventListener("pointerleave", leave);
      handle.current?.free();
      handle.current = null;
    };
  }, [kind, id]);

  useEffect(() => {
    if (spin) handle.current?.spin();
  }, [spin]);

  useEffect(() => {
    if (state) handle.current?.set(state);
  }, [state]);

  useEffect(() => {
    handle.current?.rest(rest);
  }, [rest]);

  return <canvas ref={ref} aria-hidden className={`block ${className}`} />;
}
