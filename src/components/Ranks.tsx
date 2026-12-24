import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { RANKS, type Item } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { useShop, type Word } from "@/lib/shop";
import { flyToCart } from "@/lib/fly";
import Object3D from "./Object3D";
import Before, { Off } from "./Before";
import RankWord, { NAME_COLOURS, PixelText, rankOf, tagWidth } from "./RankWord";
import { Count, EASE, Rise, Roll, Words } from "./Motion";

const TOP = RANKS[RANKS.length - 1];
const FREE = [2, 6, 0, 0];
const PERKS: [Word, (top: boolean) => Word][] = [
  ["homes", () => "instead"], ["slots", () => "instead"], ["coins", () => "afk"], ["kits", (top) => (top ? "kitFull" : "kitGear")],
];

function Perks({ item }: { item: Item }) {
  const { t } = useShop();
  return (
    <dl className="flex flex-1 flex-col justify-center gap-5">
      {PERKS.map(([word, note], i) => {
        const n = Number(item.perks![i][1]);
        const most = Number(TOP.perks![i][1]);
        return (
          <div key={word}>
            <div className="flex items-end justify-between gap-4">
              <dt>
                <span className="block text-[17px] font-semibold leading-tight">{t(word)}</span>
                <span className="mt-0.5 block text-[14px] leading-snug text-soft">{t(note(item === TOP), { n: FREE[i] })}</span>
              </dt>
              <dd className="text-[34px] font-extrabold leading-none tracking-[-0.045em]"><Count to={n} /></dd>
            </div>
            <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-[#2b2b31]" aria-hidden>
              <motion.span className="block h-full origin-left rounded-full" style={{ background: item.colour }} initial={{ scaleX: 0 }} animate={{ scaleX: n / most }} transition={{ duration: 0.9, ease: EASE, delay: 0.15 + i * 0.07 }} />
            </span>
          </div>
        );
      })}
    </dl>
  );
}

function Panel({ item, stage }: { item: Item; stage: React.RefObject<HTMLElement> }) {
  const { add, setOpen, lines } = useCart();
  const { t, price } = useShop();
  const inCart = lines.some((l) => l.item.id === item.id);
  const buy = () => {
    if (inCart) return setOpen(true);
    add(item, 1);
    flyToCart(stage.current);
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-[26px] bg-page p-5 md:rounded-[32px] md:p-7">
      <Before item={item} className="mb-1.5" />
      <div className="flex flex-wrap items-baseline gap-x-2.5">
        <Roll value={price(item)} className="text-[48px] font-extrabold leading-[1.1] tracking-[-0.05em] md:text-[56px]" />
        <span className="whitespace-nowrap text-[16px] font-medium text-soft">{t("days", { n: item.days! })}</span>
      </div>
      <div className="flex flex-1 flex-col py-6"><Perks item={item} /></div>
      <p className="mb-5 flex items-start gap-2.5 text-[15px] leading-snug text-soft">
        <Check size={18} strokeWidth={3} className="mt-px shrink-0" style={{ color: item.colour }} />
        {t("rankExtra")}
      </p>
      <button className="pill pill-white h-16 w-full text-[18px]" onClick={buy}>{inCart ? t("inCart") : t("get", { name: item.short })}</button>
    </div>
  );
}

function Tag({ rank, name, scale }: { rank: ReturnType<typeof rankOf>; name?: string; scale: number }) {
  const [from, to] = NAME_COLOURS[rank];
  return (
    <span className="inline-flex items-start bg-black/45" style={{ padding: `${scale}px ${scale * 3}px 0`, gap: scale * 3 }}>
      <RankWord rank={rank} scale={scale} />
      <AnimatePresence initial={false}>
        {name && (
          <motion.span key={name} className="overflow-hidden" initial={{ width: 0 }} animate={{ width: "auto" }} exit={{ width: 0 }} transition={{ duration: 0.45, ease: EASE }}>
            <PixelText text={name} from={from} to={to} scale={scale} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

function RankCard({ item, on, wide, onPick }: { item: Item; on: boolean; wide: boolean; onPick: () => void }) {
  const { price, player, skin } = useShop();
  const rank = rankOf(item.id);
  const stage = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const open = on || !wide;
  const name = player?.name || "Steve";
  const scale = wide && on && tagWidth(rank, name) * 3 < 330 ? 3 : 2;
  return (
    <motion.article
      data-rank={rank}
      onPointerEnter={(e) => e.pointerType !== "touch" && setNear(true)}
      onPointerLeave={() => setNear(false)}
      style={wide ? { background: item.deep, flexGrow: on ? 5.1 : near ? 1.25 : 1 } : { background: item.deep }}
      className={`relative shrink-0 overflow-hidden rounded-[32px] md:rounded-[44px] ${wide ? "h-[720px] min-w-0 basis-0 [transition:flex-grow_0.75s_cubic-bezier(0.22,1,0.36,1)]" : "flex w-[86vw] max-w-[400px] snap-center flex-col p-2.5"}`}
    >
      <div ref={stage} className={wide ? "absolute inset-y-0 w-[440px] -translate-x-1/2 [transition:left_0.75s_cubic-bezier(0.22,1,0.36,1)]" : "relative h-[400px] shrink-0"} style={wide ? { left: on ? "27%" : "50%" } : undefined}>
        <Object3D kind="rank" id={rank} state={`${skin}|${on ? 1 : 0}`} rest={!on && !near} follow className={wide ? "absolute inset-x-0 bottom-[92px] top-[92px] h-[calc(100%-184px)] w-full" : "absolute inset-x-0 bottom-0 top-10 h-[calc(100%-40px)] w-full"} />
        <span className={`absolute inset-x-0 flex justify-center ${wide ? "top-10" : "top-4"}`}><Tag rank={rank} name={open ? name : undefined} scale={scale} /></span>
      </div>
      {wide && !on && (
        <>
          {item.before && <span className="absolute inset-x-0 bottom-[78px] flex justify-center"><Off /></span>}
          <span className="absolute inset-x-0 bottom-9 text-center text-[26px] font-extrabold tracking-[-0.04em]">{price(item)}</span>
          <button className="absolute inset-0 rounded-[44px] !outline-offset-[-6px]" aria-label={`${item.name}, ${price(item)}`} onClick={onPick} />
        </>
      )}
      {wide ? (
        <AnimatePresence>
          {on && (
            <motion.div key="panel" className="absolute inset-y-4 right-4 flex w-[390px] flex-col" initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.6, ease: EASE, delay: 0.18 }}>
              <Panel item={item} stage={stage} />
            </motion.div>
          )}
        </AnimatePresence>
      ) : <Panel item={item} stage={stage} />}
    </motion.article>
  );
}

export default function Ranks() {
  const { t } = useShop();
  const [at, setAt] = useState(RANKS.length - 1);
  const [wide, setWide] = useState(() => matchMedia("(min-width: 1180px)").matches);
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const m = matchMedia("(min-width: 1180px)");
    const look = () => setWide(m.matches);
    m.addEventListener("change", look);
    return () => m.removeEventListener("change", look);
  }, []);

  useEffect(() => {
    const el = row.current;
    if (wide || !el) return;
    const middle = (c: Element) => {
      const r = c.getBoundingClientRect();
      return Math.abs(r.left + r.width / 2 - innerWidth / 2);
    };
    const look = () => {
      const cards = [...el.children];
      setAt(cards.indexOf(cards.reduce((a, b) => (middle(b) < middle(a) ? b : a))));
    };
    el.scrollTo({ left: el.scrollWidth });
    look();
    el.addEventListener("scroll", look, { passive: true });
    return () => el.removeEventListener("scroll", look);
  }, [wide]);

  return (
    <section id="ranks" className="py-16 md:py-28">
      <div className="wrap mb-10 flex flex-col justify-between gap-5 md:mb-14 md:flex-row md:items-end">
        <h2 className="title"><Words text={t("ranks")} /></h2>
        <p className="sub">{t("ranksSub")}</p>
      </div>
      <Rise className={wide ? "wrap" : ""}>
        <div ref={row} className={wide ? "flex gap-3.5" : "no-bar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 md:px-8"}>
          {RANKS.map((r, i) => <RankCard key={r.id} item={r} on={i === at} wide={wide} onPick={() => setAt(i)} />)}
        </div>
      </Rise>
    </section>
  );
}
