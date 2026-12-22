import { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, Check, Copy } from "lucide-react";
import Object3D from "./Object3D";
import { SERVER_ADDRESS } from "@/lib/links";
import { SPAWNERS } from "@/lib/catalog";
import { EASE, Words } from "./Motion";

const PIECES = [
  { kind: "key" as const, id: "tools", pose: [0.3, -0.5, -0.5], box: "left-[2%] top-[4%] w-[46%]", depth: -140, delay: 0.1 },
  { kind: "key" as const, id: "loot", pose: [0.3, 0.55, 0.55], box: "right-[-3%] top-[-4%] w-[50%]", depth: -40, delay: 0.2 },
  { kind: "spawner" as const, id: SPAWNERS.find((s) => s.mob === "creeper")!.head!, pose: [0.36, -0.62, 0], box: "left-[21%] top-[28%] w-[58%]", depth: -220, delay: 0 },
  { kind: "key" as const, id: "spawner", pose: [0.25, 0.5, -0.9], box: "left-[-4%] bottom-[-2%] w-[44%]", depth: -90, delay: 0.3 },
  { kind: "key" as const, id: "netherite", pose: [0.3, -0.5, 0.7], box: "right-[-2%] bottom-[-6%] w-[46%]", depth: -170, delay: 0.25 },
];

function Piece({ p, scroll }: { p: (typeof PIECES)[number]; scroll: ReturnType<typeof useScroll>["scrollYProgress"] }) {
  const y = useTransform(scroll, [0, 1], [0, p.depth]);
  return (
    <motion.div style={{ y }} className={`absolute aspect-square ${p.box}`}>
      <motion.div className="h-full w-full" initial={{ opacity: 0, scale: 0.5, y: 80 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 70, damping: 13, delay: 0.2 + p.delay }}>
        <Object3D kind={p.kind} id={p.id} pose={p.pose as [number, number, number]} follow className="h-full w-full" />
      </motion.div>
    </motion.div>
  );
}

function Address() {
  const [done, setDone] = useState(false);
  const copy = () =>
    navigator.clipboard.writeText(SERVER_ADDRESS).then(() => {
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    }).catch(() => undefined);
  return (
    <button onClick={copy} className="pill pill-dark h-14">
      {done ? "Copied" : SERVER_ADDRESS}
      {done ? <Check size={18} strokeWidth={2.6} className="text-go" /> : <Copy size={17} strokeWidth={2.4} className="text-soft" />}
    </button>
  );
}

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 120]);
  return (
    <section ref={ref} className="wrap relative grid items-center gap-6 pb-10 pt-[104px] lg:min-h-[min(100svh,900px)] lg:grid-cols-[1.05fr_1fr] lg:pb-16">
      <motion.div style={{ y }} className="relative z-10">
        <h1 className="text-[60px] font-extrabold leading-[0.95] tracking-[-0.055em] sm:text-[84px] lg:text-[112px] xl:text-[128px]">
          <Words text="Survival shop" delay={0.1} />
        </h1>
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE, delay: 0.45 }}>
          <p className="mt-6 max-w-[30ch] text-[20px] leading-snug text-soft md:text-[24px]">Ranks, spawners and crate keys, in your game seconds after you pay.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href="#ranks" className="pill pill-white group h-14 px-8">
              Start shopping
              <ArrowDown size={18} strokeWidth={2.6} className="transition-transform duration-300 group-hover:translate-y-1" />
            </a>
            <Address />
          </div>
        </motion.div>
      </motion.div>
      <div className="relative mx-auto aspect-square w-full max-w-[640px]">
        {PIECES.map((p) => (
          <Piece key={p.id} p={p} scroll={scrollYProgress} />
        ))}
      </div>
    </section>
  );
}
