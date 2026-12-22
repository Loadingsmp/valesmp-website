import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Lock } from "lucide-react";
import type { Kind } from "@/three/mount";
import { useShop } from "@/lib/shop";
import { DISCORD } from "@/lib/links";
import { EASE } from "./Motion";
import Object3D from "./Object3D";
import Tools from "./Tools";

type Mode = { id: string; name: string; kind: Kind; open: boolean; bg: string };
const MODES: Mode[] = [
  { id: "survival", name: "Survival", kind: "island", open: true, bg: "#1f6fff" },
  { id: "practice", name: "Practice", kind: "swords", open: false, bg: "#5a33c9" },
  { id: "bedwars", name: "Bedwars", kind: "bed", open: false, bg: "#0f8a6d" },
];

function ModeCard({ mode, i, ready, hot, onHot, onOpen }: { mode: Mode; i: number; ready: boolean; hot: boolean; onHot: (on: boolean) => void; onOpen: (r: DOMRect) => void }) {
  const { t, skin, player } = useShop();
  const card = useRef<HTMLButtonElement>(null);
  const [nudge, setNudge] = useState(0);
  return (
    <motion.button
      ref={card}
      type="button"
      aria-disabled={!mode.open}
      onPointerEnter={(e) => e.pointerType !== "touch" && onHot(true)}
      onPointerLeave={() => onHot(false)}
      onClick={() => (mode.open ? onOpen(card.current!.getBoundingClientRect()) : setNudge((n) => n + 1))}
      initial={{ opacity: 0, y: 120 }}
      animate={ready ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 1, ease: EASE, delay: 0.25 + i * 0.1 }}
      style={{ background: mode.bg, flexGrow: (mode.open ? 1.75 : 1) + (hot ? 0.28 : 0) }}
      className={`group relative flex basis-0 overflow-hidden rounded-[32px] text-left outline-offset-4 [transition:flex-grow_0.7s_cubic-bezier(0.22,1,0.36,1)] md:min-h-0 md:rounded-[44px] ${mode.open ? "min-h-[380px]" : "min-h-[190px] cursor-not-allowed"}`}
    >
      <Object3D
        kind={mode.kind}
        state={mode.open ? `${skin}|${player?.name || ""}` : undefined}
        area={card}
        spin={nudge}
        zoom={mode.open ? 1.08 : 1}
        className={mode.open ? "absolute inset-x-0 top-[-16%] h-[116%] w-full md:top-[-12%] md:h-[112%]" : "absolute right-0 top-0 h-full w-[54%] md:inset-x-0 md:top-[6%] md:h-[66%] md:w-full"}
      />
      {!mode.open && (
        <span className="absolute left-6 top-6 flex items-center gap-2 rounded-full bg-black/25 px-4 py-2 text-[14px] font-semibold md:left-8 md:top-8 md:text-[15px]">
          <Lock size={14} strokeWidth={2.8} />
          {t("soon")}
        </span>
      )}
      <span className="relative mt-auto flex w-full items-end justify-between gap-4 p-6 md:p-9">
        <span className="min-w-0">
          <span className={`block font-extrabold leading-[0.95] tracking-[-0.055em] ${mode.open ? "text-[56px] md:text-[64px] xl:text-[104px]" : "text-[36px] lg:text-[46px] xl:text-[56px]"}`}>{mode.name}</span>
          {mode.open && <span className="mt-3 block text-[17px] font-medium md:text-[20px]">{t("pickText")}</span>}
        </span>
        {mode.open && (
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-white text-black transition-transform duration-500 ease-out group-hover:scale-110 md:h-20 md:w-20">
            <ArrowRight size={28} strokeWidth={2.4} className="transition-transform duration-500 ease-out group-hover:translate-x-1" />
          </span>
        )}
      </span>
    </motion.button>
  );
}

export default function Picker({ ready, onOpen }: { ready: boolean; onOpen: (r: DOMRect) => void }) {
  const { t } = useShop();
  const [hot, setHot] = useState("");
  return (
    <div className="flex min-h-[100svh] flex-col px-4 pb-4 md:h-[100svh] md:px-8 md:pb-8">
      <motion.header className="flex h-[84px] shrink-0 items-center justify-between gap-3 md:h-[100px]" initial={{ opacity: 0 }} animate={ready ? { opacity: 1 } : {}} transition={{ duration: 0.6, delay: 0.15 }}>
        <img src="/art/logo.png" alt="ValeSMP" width={134} height={68} className="pixel h-auto w-[104px] sm:w-[134px]" />
        <span className="flex gap-2">
          <a href={DISCORD} target="_blank" rel="noreferrer" className="pill pill-dark hidden md:inline-flex">Discord</a>
          <Tools />
        </span>
      </motion.header>
      <h1 className="overflow-hidden pb-6 pt-2 text-[40px] font-extrabold leading-[1.08] tracking-[-0.05em] md:pb-7 md:text-[64px]">
        <motion.span className="block" initial={{ y: "115%" }} animate={ready ? { y: 0 } : {}} transition={{ duration: 0.9, ease: EASE, delay: 0.12 }}>
          {t("pick")}
        </motion.span>
      </h1>
      <div className="flex flex-1 flex-col gap-3 md:min-h-[380px] md:flex-row md:gap-4">
        {MODES.map((m, i) => (
          <ModeCard key={m.id} mode={m} i={i} ready={ready} hot={hot === m.id} onHot={(on) => setHot(on ? m.id : "")} onOpen={onOpen} />
        ))}
      </div>
    </div>
  );
}
