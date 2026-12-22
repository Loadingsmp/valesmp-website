import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { Plus } from "lucide-react";
import { KEYS, type Item } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { useShop, type Word } from "@/lib/shop";
import { flyToCart } from "@/lib/fly";
import Object3D from "./Object3D";
import Stepper from "./Stepper";
import { EASE, Roll } from "./Motion";

export const keyArt = (item: Item) => (item.crate || "").replace("-crate", "");

const LOOK: Record<string, { bg: string; ink: string; word: string; size: number }> = {
  common: { bg: "#39424e", ink: "#ffffff", word: "#4b5665", size: 21.5 },
  tools: { bg: "#6a35e0", ink: "#ffffff", word: "#8150f0", size: 34 },
  netherite: { bg: "#d5caf4", ink: "#17121f", word: "#beb0e8", size: 22.5 },
  loot: { bg: "#ffc62b", ink: "#231900", word: "#f3ad00", size: 42 },
  spawner: { bg: "#10275c", ink: "#ffffff", word: "#1c3c86", size: 22 },
};
const STEP = 0.65;

export default function Keys() {
  const { add } = useCart();
  const { t, price } = useShop();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [spin, setSpin] = useState(0);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => setAt(Math.min(KEYS.length - 1, Math.max(0, Math.round(p * (KEYS.length - 1))))));
  const item = KEYS[at];
  const art = keyArt(item);
  const look = LOOK[art];
  const n = counts[item.id] || 1;
  const go = (i: number) => window.scrollTo({ top: section.current!.getBoundingClientRect().top + scrollY + i * STEP * innerHeight + 2 });

  return (
    <section id="keys" ref={section} style={{ height: `${(1 + (KEYS.length - 1) * STEP) * 100}svh` }} className="relative !scroll-mt-0">
      <motion.div className="sticky top-0 h-[100svh] min-h-[600px] overflow-hidden rounded-[36px] md:rounded-[56px]" initial={false} animate={{ backgroundColor: look.bg, color: look.ink }} transition={{ duration: 0.55, ease: EASE }}>
          <motion.span
            key={art}
            aria-hidden
            className="absolute inset-x-0 top-[13%] flex h-[42%] items-center justify-center whitespace-nowrap font-extrabold leading-none tracking-[-0.07em] md:top-[14%] md:h-[56%]"
            style={{ fontSize: `min(${look.size}vw, 62svh)`, color: look.word }}
            initial={{ y: "70%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            {item.short}
          </motion.span>
        <div ref={stage} className="absolute inset-x-0 top-[132px] h-[44%] md:top-[118px] md:h-[68%]">
          <Object3D kind="show" id="common" state={art} spin={spin} follow className="h-full w-full" />
        </div>
        <div className="wrap absolute inset-x-0 top-[88px] flex justify-center md:top-[96px]">
          <div className="no-bar flex max-w-full gap-1 overflow-x-auto rounded-full bg-black/15 p-1" role="tablist" aria-label={t("keys")}>
            {KEYS.map((k, i) => (
              <button key={k.id} role="tab" aria-selected={i === at} onClick={() => go(i)} className="relative h-10 shrink-0 rounded-full px-3.5 text-[14px] font-semibold md:h-11 md:px-5 md:text-[15px]">
                {i === at && <motion.span layoutId="key" className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                <span className={`relative transition-colors ${i === at ? "text-black" : ""}`}>{k.short}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="wrap absolute inset-x-0 bottom-6 grid gap-5 md:bottom-10 md:grid-cols-[1fr_auto] md:items-end">
            <motion.div key={item.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }}>
              <h2 className="text-[34px] font-extrabold leading-[1.02] tracking-[-0.045em] md:text-[56px]">{t("key", { name: item.short })}</h2>
              <p className="mt-2 max-w-[46ch] text-[16px] font-medium leading-snug md:mt-3 md:text-[18px]">{t(item.id as Word)}</p>
            </motion.div>
          <div className="flex flex-col gap-4 rounded-[28px] bg-black/15 p-4 md:w-[380px] md:p-5">
            <div className="flex items-center justify-between gap-3">
              <span>
                <Roll value={price(item.cents, n)} className="text-[32px] font-extrabold leading-tight tracking-[-0.045em] md:text-[38px]" />
                <span className="block text-[14px] font-medium">{t("amount", { n: n * item.unit })}</span>
              </span>
              <Stepper value={n} max={item.max} onChange={(v) => setCounts({ ...counts, [item.id]: v })} label={item.name} tone="tint" />
            </div>
            <button className="pill h-14 w-full bg-white text-black hover:bg-white/85" onClick={() => { add(item, n); setCounts({ ...counts, [item.id]: 1 }); setSpin((s) => s + 1); flyToCart(stage.current); }}>
              <Plus size={18} strokeWidth={2.8} /> {t("add")}
            </button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
