import { useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { RANKS, usd } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import RankCard from "./RankCard";
import { Count, Rise, Roll, Words } from "./Motion";

export default function Ranks() {
  const { add, setOpen, lines, name } = useCart();
  const [at, setAt] = useState(RANKS.length - 1);
  const item = RANKS[at];
  const inCart = lines.some((l) => l.item.id === item.id);
  return (
    <section id="ranks" className="wrap py-16 md:py-28">
      <div className="mb-10 flex flex-col justify-between gap-5 md:mb-14 md:flex-row md:items-end">
        <h2 className="title"><Words text="Ranks" /></h2>
        <p className="sub">30 days each. Buy again and the days add up.</p>
      </div>
      <Rise>
        <div className="grid overflow-hidden rounded-[32px] bg-card md:rounded-[44px] lg:grid-cols-[1.08fr_1fr]">
          <div className="relative flex min-h-[430px] items-center justify-center overflow-hidden bg-[#1b1b1f] px-6 [container-type:inline-size] sm:min-h-[600px] lg:min-h-[600px]">
            <div className="relative w-full max-w-[500px] translate-y-[33%]" style={{ perspective: 1400 }}>
              <div className="invisible aspect-[1.586] w-full" />
              {RANKS.map((r, i) => {
                const back = (i - at + RANKS.length) % RANKS.length;
                return (
                  <motion.div
                    key={r.id}
                    className="absolute inset-0"
                    initial={false}
                    animate={{ y: `${back * -23}%`, scale: 1 - back * 0.045, zIndex: 10 - back }}
                    transition={{ type: "spring", stiffness: 210, damping: 24, delay: back * 0.03 }}
                    onClick={() => setAt(i)}
                    style={{ cursor: back ? "pointer" : "default", }}
                  >
                    <RankCard item={r} name={name.trim()} live={back === 0} />
                  </motion.div>
                );
              })}
            </div>
          </div>
          <div className="flex flex-col p-6 md:p-10 lg:p-12">
            <div className="flex rounded-full bg-lift p-1" role="tablist" aria-label="Ranks">
              {RANKS.map((r, i) => (
                <button key={r.id} role="tab" aria-selected={i === at} onClick={() => setAt(i)} className="relative h-11 flex-1 rounded-full text-[14px] font-semibold sm:text-[16px]">
                  {i === at && <motion.span layoutId="rank" className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                  <span className={`relative transition-colors ${i === at ? "text-black" : "text-soft hover:text-white"}`}>{r.short}</span>
                </button>
              ))}
            </div>
            <div className="mt-9 flex items-baseline gap-3">
              <Roll value={usd(item.cents)} className="text-[52px] font-extrabold leading-[1.1] tracking-[-0.05em] md:text-[72px]" />
              <span className="whitespace-nowrap text-[16px] font-medium text-soft md:text-[18px]">for {item.days} days</span>
            </div>
            <dl className="mt-6 flex-1">
              {item.perks!.map(([label, value, note]) => (
                <div key={label} className="flex items-center justify-between gap-4 border-b border-line py-4">
                  <dt>
                    <span className="block text-[17px] font-semibold">{label}</span>
                    <span className="block text-[14px] text-soft">{note}</span>
                  </dt>
                  <dd className="text-[32px] font-extrabold tracking-[-0.04em]"><Count to={Number(value)} /></dd>
                </div>
              ))}
              <div className="flex items-start gap-3 pt-5 text-[16px] text-soft">
                <Check size={20} strokeWidth={2.8} className="mt-0.5 shrink-0" style={{ color: item.colour }} />
                Fly at spawn, a coloured name and a higher place in the tab
              </div>
            </dl>
            <button className="pill pill-white mt-8 h-16 w-full text-[18px]" onClick={() => { if (!inCart) add(item, 1); setOpen(true); }}>
              {inCart ? "In your cart" : `Get ${item.short}`}
            </button>
          </div>
        </div>
      </Rise>
    </section>
  );
}
