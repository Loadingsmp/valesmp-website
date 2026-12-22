import { useEffect, useRef, useState } from "react";
import { calm } from "@/lib/calm";
import { warm } from "@/lib/three";
import { languageReady, useShop } from "@/lib/shop";
import { PLAN, TILE, sprite } from "@/lib/blocks";

const SEEN = "valesmp-loaded";
const FALL = 0.34;
const HIGH = 44;
const ORDER = PLAN.map((b, i) => ({ ...b, i })).sort((a, b) => a.x + a.z + a.y - b.x - b.z - b.y || a.y - b.y);

function image(src: string) {
  return new Promise<void>((done) => {
    const i = new Image();
    i.onload = i.onerror = () => done();
    i.src = src;
  });
}

function jobs(shop: boolean) {
  return [
    document.fonts.load("800 48px Onest").then(() => undefined),
    document.fonts.load("500 16px Onest").then(() => undefined),
    image("/art/logo.png"),
    languageReady.then(() => undefined),
    warm(shop ? [["hero", "hero"]] : [["island", "island"], ["swords", "swords"], ["bed", "bed"]]),
  ].map((p) => Promise.race([p.catch(() => undefined), new Promise<void>((r) => setTimeout(r, 9000))]));
}

export default function Loader({ shop, onReveal, onDone }: { shop: boolean; onReveal: () => void; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { t } = useShop();
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const quiet = calm();
    const least = quiet ? 0.2 : sessionStorage.getItem(SEEN) === "1" ? 0.65 : 1.5;
    const work = jobs(shop);
    let done = 0;
    work.forEach((p) => p.then(() => done++));
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const zoom = Math.max(2, Math.round((el.clientWidth / 112) * Math.min(2, window.devicePixelRatio || 1)));
    el.width = 112 * zoom;
    el.height = 136 * zoom;
    ctx.imageSmoothingEnabled = false;
    const art = PLAN.map((b, i) => sprite(b.tone, i));
    const born = PLAN.map(() => -1);
    let raf = 0;
    let out = 0;
    let shift = 0;
    let pull = 0;
    let value = 0;
    let last = performance.now();
    const start = last;
    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const time = (now - start) / 1000;
      value = Math.min(value + dt / least, 0.12 + (done / work.length) * 0.88);
      const count = Math.floor(value * PLAN.length + 0.001);
      PLAN.forEach((b, i) => {
        if (i >= count || born[i] >= 0) return;
        born[i] = time;
        if (b.tone === "gift") born[i] += 0.1;
      });
      born.forEach((b, i) => {
        if (b > 0 && time - b >= FALL && time - dt - b < FALL) pull += PLAN[i].tone === "gift" ? 34 : 7;
      });
      pull += (-shift * 260 - pull * 17) * dt;
      shift += pull * dt;
      ctx.clearRect(0, 0, el.width, el.height);
      const sway = shift + Math.sin(time * 2.2) * 0.9;
      for (const b of ORDER) {
        const age = time - born[b.i];
        if (born[b.i] < 0 || age < 0) continue;
        const k = quiet ? 1 : Math.min(1, age / FALL);
        ctx.globalAlpha = Math.min(1, k * 7);
        const x = 48 + (b.x - b.z) * 8;
        const y = 66 + (b.x + b.z) * 4 - b.y * 8 + sway - (1 - k * k) * HIGH;
        ctx.drawImage(art[b.i], Math.round(x * zoom), Math.round(y * zoom), TILE * zoom, TILE * zoom);
      }
      ctx.globalAlpha = 1;
      const landed = born[PLAN.length - 1] >= 0 && time - born[PLAN.length - 1] > FALL + (quiet ? 0 : 0.3);
      if (!out && landed && done === work.length) {
        out = now;
        sessionStorage.setItem(SEEN, "1");
        setLeaving(true);
        onReveal();
      }
      if (out && now - out > 950) return onDone();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      role="progressbar"
      aria-label={t("loading")}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#1f6fff] ${leaving ? "pointer-events-none" : ""}`}
      style={shop
        ? { transition: "opacity 0.45s ease-out", opacity: leaving ? 0 : 1 }
        : { transition: "transform 0.9s cubic-bezier(0.76,0,0.24,1), border-radius 0.5s", transform: leaving ? "translateY(-101%)" : "none", borderRadius: leaving ? "0 0 56px 56px" : 0 }}
    >
      <div className="flex flex-col items-center" style={{ transition: "transform 0.6s cubic-bezier(0.22,1,0.36,1)", transform: leaving ? (shop ? "scale(1.12)" : "translateY(18vh)") : "none" }}>
        <canvas ref={canvas} aria-hidden className="pixel w-[336px] md:w-[448px]" />
        <img src="/art/logo.png" alt="ValeSMP" width={134} height={68} className="pixel -mt-5 h-auto w-[268px]" />
      </div>
    </div>
  );
}
