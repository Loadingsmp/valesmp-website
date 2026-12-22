import { useEffect, useRef, useState } from "react";
import { calm } from "@/lib/calm";
import { engine } from "@/lib/three";
import { languageReady, useShop } from "@/lib/shop";

const SHADES = ["#1c1d21", "#18191d", "#202126"];
const SEEN = "valesmp-loaded";

function image(src: string) {
  return new Promise<void>((done) => {
    const i = new Image();
    i.onload = i.onerror = () => done();
    i.src = src;
  });
}

function jobs() {
  return [
    document.fonts.load("800 48px Onest").then(() => undefined),
    document.fonts.load("500 16px Onest").then(() => undefined),
    image("/brand/logo.webp"),
    image("/art/logo.png"),
    image("/art/creeper.png"),
    image("/art/fox.png"),
    engine().then((m) => new Promise<void>((r) => requestAnimationFrame(() => { m.prepare(); r(); }))),
    languageReady.then(() => undefined),
    image("/ranks/vale.png"),
    image("/ranks/letters.png"),
  ].map((p) => Promise.race([p.catch(() => undefined), new Promise<void>((r) => setTimeout(r, 6000))]));
}

export default function Loader({ onReveal, onDone }: { onReveal: () => void; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState(0);
  const { t } = useShop();
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const quiet = calm();
    const again = sessionStorage.getItem(SEEN) === "1";
    const least = quiet || again ? 500 : 1900;
    const work = jobs();
    let done = 0;
    work.forEach((p) => p.then(() => done++));
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let cell = 0;
    let cells: { x: number; y: number; at: number; shade: string }[] = [];
    const layout = () => {
      el.width = innerWidth * dpr;
      el.height = innerHeight * dpr;
      cell = Math.round((innerWidth < 768 ? 44 : 64) * dpr);
      const cols = Math.ceil(el.width / cell / 2) + 1;
      const rows = Math.ceil(el.height / cell / 2) + 1;
      const far = Math.hypot(cols, rows);
      cells = [];
      for (let y = -rows; y < rows; y++) for (let x = -cols; x < cols; x++) {
        const noise = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
        cells.push({ x: el.width / 2 + x * cell, y: el.height / 2 + y * cell, at: (Math.hypot(x + 0.5, y + 0.5) / far) * 0.86 + noise * 0.12, shade: SHADES[Math.floor(noise * 3)] });
      }
    };
    layout();
    window.addEventListener("resize", layout);
    const start = performance.now();
    let value = 0;
    let out = 0;
    let raf = 0;
    let revealed = false;
    let last = start;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const goal = Math.min(done / work.length, (now - start) / least);
      value = Math.min(1, value + Math.max(0, goal - value) * (1 - Math.exp(-dt * 9)) + (goal >= 1 ? dt * 0.35 : 0));
      setShown(Math.min(100, Math.floor(value * 100 + 0.001)));
      ctx.clearRect(0, 0, el.width, el.height);
      if (value >= 1) {
        if (!revealed) {
          revealed = true;
          sessionStorage.setItem(SEEN, "1");
          setLeaving(true);
          onReveal();
        }
        out += dt / (quiet ? 0.3 : 0.85);
      }
      const gap = Math.max(1, Math.round(1.5 * dpr));
      for (const c of cells) {
        const gone = Math.min(1, Math.max(0, (out * 1.25 - c.at) / 0.22));
        if (gone >= 1) continue;
        const size = (cell + 1) * (1 - gone * gone);
        const o = (cell - size) / 2;
        ctx.fillStyle = "#0a0a0c";
        ctx.fillRect(c.x + o, c.y + o, size, size);
        const fill = Math.min(1, Math.max(0, (value * 1.04 - c.at) / 0.05));
        if (fill > 0) {
          const inner = (cell - gap * 2) * fill * (1 - gone);
          const p = (cell - inner) / 2;
          const age = (value * 1.04 - c.at) / 0.16;
          ctx.fillStyle = age < 1 && value < 1 ? "#35d32f" : c.shade;
          ctx.globalAlpha = age < 1 && value < 1 ? 1 - age * 0.75 : 1;
          ctx.fillRect(c.x + p, c.y + p, inner, inner);
          ctx.globalAlpha = 1;
        }
      }
      if (out < 1.02) raf = requestAnimationFrame(tick);
      else onDone();
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", layout);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[100]" role="progressbar" aria-valuenow={shown} aria-label={t("loading")}>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <div className={`absolute inset-0 flex flex-col items-center justify-center transition duration-300 ${leaving ? "scale-95 opacity-0" : ""}`}>
        <img src="/brand/logo.webp" alt="ValeSMP" className="w-[260px] md:w-[400px]" />
      </div>
      <div className={`absolute inset-x-6 bottom-5 flex items-end justify-between transition duration-300 md:inset-x-10 md:bottom-8 ${leaving ? "translate-y-6 opacity-0" : ""}`}>
        <span className="pb-2 text-[15px] font-medium text-soft">{t("loading")}</span>
        <span className="text-[72px] font-extrabold leading-none tracking-[-0.05em] tabular-nums md:text-[128px]">{shown}<span className="text-soft">%</span></span>
      </div>
    </div>
  );
}
