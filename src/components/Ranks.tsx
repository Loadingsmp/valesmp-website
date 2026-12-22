import { useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { RANKS } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { useShop, type Word } from "@/lib/shop";
import Object3D from "./Object3D";
import RankWord, { NAME_COLOURS, PixelText, rankOf } from "./RankWord";
import { Count, Rise, Roll, Words } from "./Motion";

const PERKS: [Word, (at: number) => [Word, Record<string, number>]][] = [
  ["homes", () => ["instead", { n: 2 }]],
  ["slots", () => ["instead", { n: 6 }]],
  ["coins", () => ["afk", {}]],
  ["kits", (at) => [at === RANKS.length - 1 ? "kitFull" : "kitGear", {}]],
];

export default function Ranks() {
  const { add, setOpen, lines } = useCart();
  const { t, price, player } = useShop();
  const [at, setAt] = useState(RANKS.length - 1);
  const item = RANKS[at];
  const rank = rankOf(item.id);
  const [from, to] = NAME_COLOURS[rank];
  const name = player?.name || "Steve";
  const inCart = lines.some((l) => l.item.id === item.id);
  return (
    <section id="ranks" className="wrap py-16 md:py-28">
      <div className="mb-10 flex flex-col justify-between gap-5 md:mb-14 md:flex-row md:items-end">
        <h2 className="title"><Words text={t("ranks")} /></h2>
        <p className="sub">{t("ranksSub")}</p>
      </div>
      <Rise>
        <div className="grid overflow-hidden rounded-[32px] bg-card md:rounded-[44px] lg:grid-cols-[1.1fr_1fr]">
          <motion.div className="relative h-[480px] overflow-hidden sm:h-[600px] lg:h-auto lg:min-h-[740px]" initial={false} animate={{ backgroundColor: item.dark }} transition={{ duration: 0.6 }}>
            <Object3D kind="player" state={`${player?.head || "MHF_Steve"}|${rank}`} follow className="absolute inset-x-0 bottom-6 top-14 h-[calc(100%-80px)] w-full md:top-20 md:h-[calc(100%-112px)]" />
            {[2, 3].map((s) => (
              <motion.div key={`${rank}-${s}`} className={`absolute inset-x-0 top-[12%] items-start justify-center md:top-[15%] ${s === 2 ? "flex md:hidden" : "hidden md:flex"}`} style={{ gap: s * 3 }} initial={{ y: -22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 320, damping: 17, delay: 0.12 }}>
                <RankWord rank={rank} scale={s} />
                <PixelText text={name} from={from} to={to} scale={s} />
              </motion.div>
            ))}
            <div className="absolute bottom-4 left-4 flex items-start bg-black/45 px-2 pb-1 pt-1.5 md:bottom-6 md:left-6" style={{ gap: 6 }}>
              <RankWord rank={rank} scale={2} />
              <PixelText text={name} from={from} to={to} scale={2} />
              <PixelText text="▶" from="#8b8b8b" scale={2} />
              <PixelText text="gg" scale={2} />
            </div>
          </motion.div>
          <div className="flex flex-col p-5 md:p-10 lg:p-12">
            <div className="grid grid-cols-4 gap-1 rounded-[22px] bg-lift p-1.5" role="tablist" aria-label={t("ranks")}>
              {RANKS.map((r, i) => (
                <button key={r.id} role="tab" aria-selected={i === at} aria-label={r.short} onClick={() => setAt(i)} className="relative grid h-14 place-items-center rounded-[16px]">
                  {i === at && <motion.span layoutId="rank" className="absolute inset-0 rounded-[16px] bg-[#44444d]" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                  <RankWord rank={rankOf(r.id)} scale={1} className="relative xl:hidden" />
                  <RankWord rank={rankOf(r.id)} scale={2} className="relative hidden xl:block" />
                </button>
              ))}
            </div>
            <div className="mt-9 flex flex-wrap items-baseline gap-x-3">
              <Roll value={price(item.cents)} className="text-[52px] font-extrabold leading-[1.1] tracking-[-0.05em] md:text-[72px]" />
              <span className="whitespace-nowrap text-[16px] font-medium text-soft md:text-[18px]">{t("days", { n: item.days! })}</span>
            </div>
            <dl className="mt-6 flex-1">
              {PERKS.map(([word, note], i) => {
                const [w, v] = note(at);
                return (
                  <div key={word} className="flex items-center justify-between gap-4 border-b border-line py-4">
                    <dt>
                      <span className="block text-[17px] font-semibold">{t(word)}</span>
                      <span className="block text-[14px] text-soft">{t(w, v)}</span>
                    </dt>
                    <dd className="text-[32px] font-extrabold tracking-[-0.04em]"><Count to={Number(item.perks![i][1])} /></dd>
                  </div>
                );
              })}
              <div className="flex items-start gap-3 pt-5 text-[16px] text-soft">
                <Check size={20} strokeWidth={2.8} className="mt-0.5 shrink-0" style={{ color: item.colour }} />
                {t("rankExtra")}
              </div>
            </dl>
            <button className="pill pill-white mt-8 h-16 w-full text-[18px]" onClick={() => { if (!inCart) add(item, 1); setOpen(true); }}>
              {inCart ? t("inCart") : t("get", { name: item.short })}
            </button>
          </div>
        </div>
      </Rise>
    </section>
  );
}
