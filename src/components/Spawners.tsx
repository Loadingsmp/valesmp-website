import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { SPAWNERS, compact, usd, type Item } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { flyToCart } from "@/lib/fly";
import Object3D from "./Object3D";
import Stepper from "./Stepper";
import { EASE, Rise, Roll, Words } from "./Motion";

const TOP = Math.max(...SPAWNERS.map((s) => s.perHour || 0));
const SORTS = [["earn", "Best earners"], ["cheap", "Cheapest"], ["name", "A to Z"]] as const;

function SpawnerCard({ item }: { item: Item }) {
  const { add } = useCart();
  const [n, setN] = useState(1);
  const [spin, setSpin] = useState(0);
  const card = useRef<HTMLElement>(null);
  return (
    <article ref={card} className="group flex h-full flex-col rounded-[28px] bg-card p-5 transition-colors duration-500 hover:bg-[#1b1b20] md:rounded-[32px] md:p-6">
      <Object3D kind="spawner" id={item.head} area={card} spin={spin} className="mx-auto h-[190px] w-full" />
      <h3 className="mt-3 text-[24px] font-extrabold leading-tight tracking-[-0.035em]">{item.short}</h3>
      <p className="mt-1 flex-1 text-[15px] leading-snug text-soft">{item.drops}</p>
      <div className="mt-5">
        <div className="flex justify-between text-[14px] font-medium">
          <span className="text-soft">In-game money an hour</span>
          <span>{compact(item.perHour || 0)}</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
          <motion.div className="h-full rounded-full bg-go" initial={{ width: 0 }} whileInView={{ width: `${Math.max(5, Math.sqrt((item.perHour || 0) / TOP) * 100)}%` }} viewport={{ once: true }} transition={{ duration: 1.1, ease: EASE, delay: 0.2 }} />
        </div>
      </div>
      <div className="mt-5 flex items-end justify-between gap-2">
        <div>
          <Roll value={usd(item.cents * n)} className="text-[28px] font-extrabold leading-tight tracking-[-0.04em]" />
          <span className="block text-[14px] font-medium text-soft">{n * item.unit} spawners</span>
        </div>
        <Stepper value={n} max={item.max} onChange={setN} label={`Packs of 10 ${item.name}s`} />
      </div>
      <button className="pill pill-dark mt-4 w-full group-hover:bg-white group-hover:text-black" onClick={() => { add(item, n); setN(1); setSpin((s) => s + 1); flyToCart(card.current); }}>
        <Plus size={18} strokeWidth={2.8} /> Add to cart
      </button>
    </article>
  );
}

export default function Spawners() {
  const [sort, setSort] = useState<(typeof SORTS)[number][0]>("earn");
  const [all, setAll] = useState(false);
  const list = useMemo(() => {
    const l = [...SPAWNERS];
    if (sort === "earn") l.sort((a, b) => (b.perHour || 0) - (a.perHour || 0));
    if (sort === "cheap") l.sort((a, b) => a.cents - b.cents);
    if (sort === "name") l.sort((a, b) => a.name.localeCompare(b.name));
    return all ? l : l.slice(0, 8);
  }, [sort, all]);
  return (
    <section id="spawners" className="wrap py-16 md:py-28">
      <div className="mb-10 flex flex-col justify-between gap-5 md:mb-14 md:flex-row md:items-end">
        <h2 className="title"><Words text="Spawners" /></h2>
        <p className="sub">Packs of 10, and they stack. Money an hour is for one spawner, at /sell prices.</p>
      </div>
      <div className="mb-6 inline-flex rounded-full bg-card p-1" role="tablist" aria-label="Sort spawners">
        {SORTS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={sort === id} onClick={() => setSort(id)} className="relative h-11 rounded-full px-4 text-[15px] font-semibold sm:px-5">
            {sort === id && <motion.span layoutId="sort" className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
            <span className={`relative transition-colors ${sort === id ? "text-black" : "text-soft hover:text-white"}`}>{label}</span>
          </button>
        ))}
      </div>
      <Rise>
        <div className="grid gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {list.map((s, i) => (
              <motion.div key={s.id} layout="position" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={{ duration: 0.55, ease: EASE, delay: i > 7 ? (i - 8) * 0.05 : 0 }}>
                <SpawnerCard item={s} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </Rise>
      <div className="mt-8 flex justify-center">
        <button className="pill pill-dark h-14 px-8" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${SPAWNERS.length}`}</button>
      </div>
    </section>
  );
}
