import { useEffect, useRef } from "react";
import data from "@/lib/ranks.json";
import { calm } from "@/lib/calm";

type Rank = "premium" | "ultimate" | "eternal" | "vale";
const sheets = new Map<string, HTMLImageElement>();

function sheet(src: string) {
  let i = sheets.get(src);
  if (!i) {
    i = new Image();
    i.src = src;
    sheets.set(src, i);
  }
  return i;
}

export const rankOf = (id: string) => id.replace("rank-", "") as Rank;

export default function RankWord({ rank, scale = 3, className = "" }: { rank: Rank; scale?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { w, h, order } = data[rank];
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const img = sheet(`/ranks/${rank}.png`);
    let shown = -1;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const f = order[calm() ? 60 : Math.floor(performance.now() / 50) % order.length];
      if (f === shown || !img.complete || !img.naturalWidth) return;
      shown = f;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, f * h, w, h, 0, 0, w, h);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [rank, w, h, order]);
  return <canvas ref={ref} width={w} height={h} role="img" aria-label={rank.toUpperCase()} style={{ width: w * scale, height: h * scale }} className={`pixel shrink-0 ${className}`} />;
}

export const NAME_COLOURS: Record<Rank, [string, string]> = {
  premium: ["#22CFE6", "#4fdcef"], ultimate: ["#FF8A14", "#ffa549"], eternal: ["#B4B0FF", "#c8c5ff"], vale: ["#B2FF1C", "#c4ff52"],
};

const cellsOf = (text: string) => {
  const { set, widths } = data.letters;
  return [...text].map((c) => ({ i: set.indexOf(c), w: c === " " ? 4 : (widths[set.indexOf(c)] ?? 5) + 1 }));
};
export const tagWidth = (rank: Rank, name: string) => data[rank].w + 9 + cellsOf(name).reduce((s, c) => s + c.w, 0);

export function PixelText({ text, from = "#ffffff", to = from, scale = 3, className = "" }: { text: string; from?: string; to?: string; scale?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cells = cellsOf(text);
  const width = Math.max(1, cells.reduce((s, c) => s + c.w, 0));
  useEffect(() => {
    const el = ref.current!;
    const img = sheet("/ranks/letters.png");
    const draw = () => {
      const make = (fill: string | CanvasGradient) => {
        const c = document.createElement("canvas");
        c.width = width;
        c.height = 8;
        const x = c.getContext("2d")!;
        let at = 0;
        for (const l of cells) {
          if (l.i >= 0) x.drawImage(img, l.i * 8, 0, 8, 8, at, 0, 8, 8);
          at += l.w;
        }
        x.globalCompositeOperation = "source-in";
        x.fillStyle = fill;
        x.fillRect(0, 0, width, 8);
        return c;
      };
      const ctx = el.getContext("2d")!;
      const g = ctx.createLinearGradient(0, 0, width, 0);
      g.addColorStop(0, from);
      g.addColorStop(1, to);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.drawImage(make("#000000"), 1, 3);
      ctx.drawImage(make(g), 0, 2);
    };
    if (img.complete && img.naturalWidth) draw();
    else img.addEventListener("load", draw, { once: true });
    return () => img.removeEventListener("load", draw);
  }, [text, from, to, width]);
  return <canvas ref={ref} width={width} height={12} role="img" aria-label={text} style={{ width: width * scale, height: 12 * scale }} className={`pixel shrink-0 ${className}`} />;
}
