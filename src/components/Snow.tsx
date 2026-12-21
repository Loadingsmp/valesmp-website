import { useEffect, useRef } from "react";

type Flake = { x: number; y: number; s: number; v: number; d: number };

export default function Snow({ density = 9000 }: { density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0;
    let h = 0;
    let unit = 2;
    let flakes: Flake[] = [];
    let frame = 0;
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w;
      canvas.height = h;
      unit = Number(getComputedStyle(document.documentElement).getPropertyValue("--s")) || 2;
      flakes = Array.from({ length: Math.round((w * h) / density) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        s: Math.random() < 0.25 ? 2 : 1,
        v: 0.3 + Math.random() * 0.6,
        d: Math.random() * Math.PI * 2,
      }));
    };
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.v;
        f.d += 0.012;
        if (f.y > h + 8) {
          f.y = -8;
          f.x = Math.random() * w;
        }
        const x = Math.round((f.x + Math.sin(f.d) * 6) / unit) * unit;
        const y = Math.round(f.y / unit) * unit;
        const size = f.s * unit;
        ctx.fillStyle = f.s === 2 ? "#ffffff" : "#c9d8f2";
        ctx.fillRect(x, y, size, size);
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
  }, [density]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
