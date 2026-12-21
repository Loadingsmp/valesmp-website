import { useEffect, useRef } from "react";

type Flake = { x: number; y: number; s: number; v: number; d: number; a: number };

export default function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    let frame = 0;
    const resize = () => {
      const r = window.devicePixelRatio || 1;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * r;
      canvas.height = h * r;
      ctx.setTransform(r, 0, 0, r, 0, 0);
      const n = Math.round(Math.min(110, (w * h) / 14000));
      flakes = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        s: Math.random() < 0.18 ? 3 : 2,
        v: 0.25 + Math.random() * 0.55,
        d: Math.random() * Math.PI * 2,
        a: 0.25 + Math.random() * 0.55,
      }));
    };
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.v;
        f.d += 0.01;
        f.x += Math.sin(f.d) * 0.25;
        if (f.y > h + 4) {
          f.y = -4;
          f.x = Math.random() * w;
        }
        ctx.fillStyle = `rgba(238, 248, 236, ${f.a * Math.max(0, 1 - f.y / h * 0.65)})`;
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
      }
      frame = requestAnimationFrame(tick);
    };
    resize();
    tick();
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
