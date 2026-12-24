import { useRef, useState, type CSSProperties } from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { SPAWNERS } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { useShop } from "@/lib/shop";
import { flyToCart } from "@/lib/fly";
import Object3D from "./Object3D";
import Face from "./Face";
import Before from "./Before";
import { EASE, Rise, Roll, Words } from "./Motion";

const BG: Record<string, string> = {
  evoker: "#7b4be0", wither_skeleton: "#c8553d", panda: "#2f9e4f", blaze: "#b3261e", skeleton: "#3b62d9", iron_golem: "#d9663b", creeper: "#f2b705", witch: "#1f8a63", spider: "#d0402f",
};
const START = SPAWNERS.findIndex((s) => s.mob === "panda");

export default function Spawners() {
  const { add } = useCart();
  const { t, price, mob, whole } = useShop();
  const [at, setAt] = useState(START);
  const [n, setN] = useState(1);
  const [spin, setSpin] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const item = SPAWNERS[at];
  const { name, drops } = mob(item);
  const long = Math.max(...name.split(" ").map((w) => w.length));
  return (
    <section id="spawners" className="wrap py-16 md:py-28">
      <div className="mb-10 flex flex-col justify-between gap-5 md:mb-14 md:flex-row md:items-end">
        <h2 className="title"><Words text={t("spawners")} /></h2>
        <p className="sub">{t("spawnSub")}</p>
      </div>
      <Rise>
        <div className="grid overflow-hidden rounded-[32px] bg-card [container-type:inline-size] md:rounded-[44px] lg:grid-cols-[1.1fr_1fr]">
          <motion.div ref={stage} className="relative h-[440px] overflow-hidden sm:h-[600px] lg:h-auto lg:min-h-[760px]" initial={false} animate={{ backgroundColor: BG[item.mob!] }} transition={{ duration: 0.5 }}>
              <motion.h3 key={item.id} className="absolute inset-x-6 top-6 font-extrabold leading-[0.92] tracking-[-0.06em] md:inset-x-10 md:top-9" style={{ fontSize: `clamp(44px, ${Math.min(9.6, 78 / long)}cqw, 124px)` }} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, ease: EASE }}>
                {name}
              </motion.h3>
            <Object3D kind="stage" id={SPAWNERS[START].head} state={item.head} spin={spin} follow className="absolute inset-x-0 bottom-0 h-[80%] w-full" />
          </motion.div>
          <div className="flex flex-col p-5 md:p-10 lg:p-12">
            <div className="grid grid-cols-5 gap-1.5 md:gap-2" role="tablist" aria-label={t("spawners")}>
              {SPAWNERS.map((s, i) => (
                <button key={s.id} role="tab" aria-selected={i === at} aria-label={mob(s).name} title={mob(s).name} onClick={() => setAt(i)} className="group relative grid aspect-square place-items-center rounded-[14px] md:rounded-[18px]">
                  {i === at && <motion.span layoutId="mob" className="absolute inset-0 rounded-[14px] bg-white md:rounded-[18px]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <Face head={s.head!} className="relative w-[70%] rounded-[5px] transition-transform duration-300 ease-out group-hover:scale-110" />
                </button>
              ))}
            </div>
            <dl className="mt-8 border-t border-line pt-6">
              <dt className="text-[15px] font-medium text-soft">{t("drops")}</dt>
              <dd className="mt-1 text-[18px] font-semibold leading-snug">{drops}</dd>
            </dl>
            <div className="mt-6 flex-1 border-t border-line pt-6">
              <span className="text-[15px] font-medium text-soft">{t("earns")}</span>
              <Roll value={whole(item.perHour! * item.unit * n)} className="mt-1 !flex text-[40px] font-extrabold leading-[1.15] tracking-[-0.05em] text-go md:text-[56px]" />
            </div>
            <div className="mt-6">
              <label htmlFor="packs" className="text-[18px] font-semibold">{t("amount", { n: whole(n * item.unit) })}</label>
              <input id="packs" type="range" min={1} max={item.max} value={n} onChange={(e) => setN(Number(e.target.value))} aria-valuetext={String(n * item.unit)} className="slide mt-2" style={{ "--at": `${((n - 1) / (item.max - 1)) * 100}%` } as CSSProperties} />
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <Before item={item} quantity={n} className="mb-1" />
                <Roll value={price(item, n)} className="text-[40px] font-extrabold leading-[1.1] tracking-[-0.05em] md:text-[48px]" />
              </div>
              <button className="pill pill-white h-16 flex-1 text-[18px]" onClick={() => { add(item, n); setSpin((s) => s + 1); flyToCart(stage.current); }}>
                <Plus size={19} strokeWidth={2.8} /> {t("add")}
              </button>
            </div>
          </div>
        </div>
      </Rise>
    </section>
  );
}
