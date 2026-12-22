import { useEffect, useRef, type RefObject } from "react";
import type { Kind } from "@/three/mount";
import type { Order } from "@/three/host";
import { engine, next, when } from "@/lib/three";

type Props = {
  kind: Kind;
  id?: string;
  className?: string;
  zoom?: number;
  area?: RefObject<HTMLElement>;
  spin?: number;
  follow?: boolean;
  state?: string;
  rest?: boolean;
};

export default function Object3D({ kind, id = kind, className = "", zoom = 1, area, spin = 0, follow = false, state, rest = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const tell = useRef<(o: (n: number) => Order) => void>(() => undefined);
  const latest = useRef({ state, rest });
  latest.current = { state, rest };

  useEffect(() => {
    const el = ref.current!;
    const n = next();
    const zone: HTMLElement | Window = follow ? window : area?.current || el;
    const box = area?.current || el;
    let alive = true;
    let asked = false;
    let seen = false;
    let raf = 0;
    let send: ((o: Order, move?: Transferable[]) => void) | null = null;
    let size = { wide: 0, high: 0 };
    let spot = { x: 0, y: 0 };
    const measure = () => send?.({ op: "size", n, ...size, density: Math.min(2, window.devicePixelRatio || 1) });
    const move = (e: Event) => {
      const p = e as PointerEvent;
      if (p.pointerType === "touch" || !seen) return;
      spot = { x: p.clientX, y: p.clientY };
      raf ||= requestAnimationFrame(() => {
        raf = 0;
        const r = follow ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : box.getBoundingClientRect();
        send?.({ op: "look", n, x: ((spot.x - r.left) / r.width - 0.5) * 2, y: ((spot.y - r.top) / r.height - 0.5) * 2 });
      });
    };
    const enter = () => send?.({ op: "lively", n, on: true });
    const leave = () => {
      send?.({ op: "lively", n, on: false });
      send?.({ op: "look", n, x: 0, y: 0 });
    };
    const build = () => {
      if (asked) return;
      asked = true;
      engine().then((m) => {
        if (!alive) return;
        send = m.send;
        when(n, () => { el.style.opacity = "1"; });
        const canvas = m.apart ? el.transferControlToOffscreen() : el;
        send({ op: "mount", n, canvas, kind, id, zoom, modal: Boolean(el.closest("[role=dialog]")), lively: follow, ...latest.current }, m.apart ? [canvas as OffscreenCanvas] : []);
        measure();
        send({ op: "see", n, on: seen });
      }).catch(() => undefined);
    };
    tell.current = (o) => send?.(o(n));
    const ro = new ResizeObserver(([e]) => {
      size = { wide: e.contentRect.width, high: e.contentRect.height };
      measure();
    });
    ro.observe(el);
    const near = new IntersectionObserver((list) => {
      if (!list[list.length - 1].isIntersecting) return;
      near.disconnect();
      build();
    }, { rootMargin: "900px 200px" });
    near.observe(el);
    const io = new IntersectionObserver((list) => {
      seen = list[list.length - 1].isIntersecting;
      send?.({ op: "see", n, on: seen });
    }, { rootMargin: "60px" });
    io.observe(el);
    zone.addEventListener("pointermove", move, { passive: true });
    if (!follow) {
      zone.addEventListener("pointerenter", enter);
      zone.addEventListener("pointerleave", leave);
    }
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      near.disconnect();
      io.disconnect();
      zone.removeEventListener("pointermove", move);
      zone.removeEventListener("pointerenter", enter);
      zone.removeEventListener("pointerleave", leave);
      send?.({ op: "free", n });
      send = null;
    };
  }, [kind, id]);

  useEffect(() => {
    if (spin) tell.current((n) => ({ op: "spin", n }));
  }, [spin]);

  useEffect(() => {
    if (state) tell.current((n) => ({ op: "set", n, state }));
  }, [state]);

  useEffect(() => {
    tell.current((n) => ({ op: "rest", n, on: rest }));
  }, [rest]);

  return <canvas key={`${kind}-${id}`} ref={ref} aria-hidden style={{ opacity: 0, transition: "opacity 0.35s" }} className={`block ${className}`} />;
}
