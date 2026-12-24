import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, Check, Copy } from "lucide-react";
import Object3D from "./Object3D";
import { SERVER_ADDRESS } from "@/lib/links";
import { useShop } from "@/lib/shop";
import { api } from "@/lib/api";
import { SALE } from "@/lib/catalog";
import { EASE } from "./Motion";

function Address() {
  const { t } = useShop();
  const [done, setDone] = useState(false);
  const copy = () =>
    navigator.clipboard.writeText(SERVER_ADDRESS).then(() => {
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    }).catch(() => undefined);
  return (
    <button onClick={copy} className="pill h-14 bg-black/20 hover:bg-black/35">
      {done ? t("copied") : SERVER_ADDRESS}
      {done ? <Check size={18} strokeWidth={2.8} /> : <Copy size={17} strokeWidth={2.4} />}
    </button>
  );
}

function Playing() {
  const { t, whole } = useShop();
  const [n, setN] = useState(0);
  useEffect(() => {
    const look = () => document.hidden || api<{ players: number | null }>("/api/online").then((r) => setN(r.players || 0)).catch(() => undefined);
    look();
    const every = setInterval(look, 60000);
    return () => clearInterval(every);
  }, []);
  if (!n) return null;
  return (
    <motion.p className="mb-3 flex items-center gap-2.5 text-[16px] font-semibold md:text-[18px]" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE }}>
      <span className="relative grid h-3 w-3 place-items-center">
        <motion.span className="absolute h-3 w-3 rounded-full bg-white" animate={{ scale: [1, 2.6], opacity: [0.7, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }} />
        <span className="h-3 w-3 rounded-full bg-white" />
      </span>
      {t("playing", { n: whole(n) })}
    </motion.p>
  );
}

export default function Hero() {
  const { t, skin, player } = useShop();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const word = useTransform(scrollYProgress, [0, 1], ["0%", "60%"]);
  const land = useTransform(scrollYProgress, [0, 1], ["0%", "-12%"]);
  const size = useTransform(scrollYProgress, [0, 1], [1, 1.18]);
  return (
    <section id="top" ref={ref} className="relative h-[100svh] min-h-[620px] overflow-hidden rounded-b-[36px] bg-[#1f6fff] md:rounded-b-[56px]">
      <motion.h1 style={{ y: word }} className="absolute inset-x-0 top-[84px] flex justify-center text-[24.5vw] font-extrabold leading-[0.95] tracking-[-0.07em] md:top-[64px] md:text-[min(23.4vw,46svh)]" aria-label="Survival">
        {[..."Survival"].map((c, i) => (
          <span key={i} aria-hidden className="-mx-[0.09em] -my-[0.12em] inline-block overflow-hidden px-[0.09em] py-[0.12em]">
            <motion.span className="inline-block" initial={{ y: "120%" }} animate={{ y: 0 }} transition={{ duration: 1, ease: EASE, delay: 0.12 + i * 0.045 }}>{c}</motion.span>
          </span>
        ))}
      </motion.h1>
      <motion.div style={{ y: land, scale: size }} className="absolute inset-x-0 bottom-[17%] top-[17%] md:bottom-[2%] md:top-[15%]">
        <motion.div className="h-full w-full" initial={{ y: "45%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 1.3, ease: EASE, delay: 0.1 }}>
          <Object3D kind="hero" state={`${skin}|${player?.name || ""}`} follow zoom={1.14} className="h-full w-full" />
        </motion.div>
      </motion.div>
      <motion.div className="wrap absolute inset-x-0 bottom-7 flex flex-col gap-5 md:bottom-11 md:flex-row md:items-end md:justify-between" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE, delay: 0.6 }}>
        <div>
          <Playing />
          {SALE.percent > 0 && (
            <a href="#ranks" className="mb-4 inline-flex min-h-10 items-center rounded-full bg-[#ffc928] px-4 py-2 text-[15px] leading-tight font-extrabold tracking-[-0.02em] text-black transition duration-300 ease-out hover:bg-[#ffd75a] active:scale-[0.96] md:min-h-11 md:px-5 md:text-[19px]">
              {t("sale", { n: SALE.percent })}
            </a>
          )}
          <p className="max-w-[30ch] text-[18px] font-medium leading-snug md:max-w-[26ch] md:text-[24px]">{t("heroText")}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Address />
          <a href="#ranks" className="pill pill-white group h-14 px-8">
            {t("start")}
            <ArrowDown size={18} strokeWidth={2.6} className="transition-transform duration-300 group-hover:translate-y-1" />
          </a>
        </div>
      </motion.div>
    </section>
  );
}
