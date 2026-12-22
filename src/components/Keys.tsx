import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { KEYS, usd, type Item } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { flyToCart } from "@/lib/fly";
import Object3D from "./Object3D";
import Stepper from "./Stepper";
import { Rise, Roll, Words } from "./Motion";

export const keyArt = (item: Item) => (item.crate || "").replace("-crate", "");

const TILE: Record<string, { bg: string; ink: string; soft: string; box: string }> = {
  common: { bg: "#3a424d", ink: "#ffffff", soft: "rgba(255,255,255,0.72)", box: "lg:col-span-2" },
  tools: { bg: "#7a3cf0", ink: "#ffffff", soft: "rgba(255,255,255,0.8)", box: "lg:col-span-2" },
  netherite: { bg: "#dcd3f5", ink: "#17121f", soft: "rgba(23,18,31,0.7)", box: "lg:col-span-2" },
  loot: { bg: "#ffc928", ink: "#241a00", soft: "rgba(36,26,0,0.72)", box: "lg:col-span-3" },
  spawner: { bg: "#0f2350", ink: "#ffffff", soft: "rgba(255,255,255,0.75)", box: "lg:col-span-3" },
};

function KeyTile({ item, i }: { item: Item; i: number }) {
  const { add } = useCart();
  const [n, setN] = useState(1);
  const [spin, setSpin] = useState(0);
  const tile = useRef<HTMLElement>(null);
  const art = keyArt(item);
  const t = TILE[art];
  const wide = i > 2;
  return (
    <Rise delay={(i % 3) * 0.08} className={t.box}>
      <article ref={tile} style={{ background: t.bg, color: t.ink }} className={`relative flex h-full flex-col overflow-hidden rounded-[32px] md:rounded-[40px] ${wide ? "lg:min-h-[420px] lg:flex-row" : ""}`}>
        <div className={wide ? "relative h-[300px] lg:absolute lg:inset-y-0 lg:right-0 lg:h-full lg:w-[58%]" : "relative h-[300px] lg:h-[340px]"}>
          <Object3D kind="key" id={art} area={tile} spin={spin} zoom={wide ? 1.04 : 1.08} className="absolute inset-0 h-full w-full" />
        </div>
        <div className={`relative flex flex-1 flex-col p-6 pt-0 md:p-8 md:pt-0 ${wide ? "lg:max-w-[54%] lg:pt-8" : ""}`}>
          <h3 className="text-[34px] font-extrabold leading-none tracking-[-0.045em] md:text-[40px]">{item.short} key</h3>
          <p className="mt-3 flex-1 text-[16px] leading-snug" style={{ color: t.soft }}>{item.picks}</p>
          <div className="mt-6 flex items-end justify-between gap-3">
            <div>
              <Roll value={usd(item.cents * n)} className="text-[32px] font-extrabold leading-tight tracking-[-0.04em]" />
              <span className="block text-[14px] font-medium" style={{ color: t.soft }}>{n * item.unit} {n * item.unit === 1 ? "key" : "keys"}</span>
            </div>
            <Stepper value={n} max={item.max} onChange={setN} label={item.name} tone="tint" />
          </div>
          <button
            className="pill mt-5 h-14 w-full hover:opacity-90"
            style={{ background: t.ink, color: t.ink === "#ffffff" ? "#000000" : "#ffffff" }}
            onClick={() => { add(item, n); setN(1); setSpin((s) => s + 1); flyToCart(tile.current); }}
          >
            <Plus size={18} strokeWidth={2.8} /> Add to cart
          </button>
        </div>
      </article>
    </Rise>
  );
}

export default function Keys() {
  return (
    <section id="keys" className="wrap py-16 md:py-28">
      <div className="mb-10 flex flex-col justify-between gap-5 md:mb-14 md:flex-row md:items-end">
        <h2 className="title"><Words text="Crate keys" /></h2>
        <p className="sub">Every crate lets you pick the reward. Your keys wait in /keys.</p>
      </div>
      <div className="grid gap-4 md:gap-5 lg:grid-cols-6">
        {KEYS.map((k, i) => <KeyTile key={k.id} item={k} i={i} />)}
      </div>
    </section>
  );
}
