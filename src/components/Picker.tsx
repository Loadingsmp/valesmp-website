import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Lock } from "lucide-react";
import Object3D from "./Object3D";
import type { Kind } from "@/three/mount";
import { DISCORD } from "@/lib/links";

const EASE = [0.22, 1, 0.36, 1] as const;

type Mode = { id: string; name: string; text: string; kind: Kind; open: boolean };
const MODES: Mode[] = [
  { id: "survival", name: "Survival", text: "Ranks, spawners and keys", kind: "island", open: true },
  { id: "practice", name: "Practice", text: "Coming soon", kind: "swords", open: false },
  { id: "bedwars", name: "Bedwars", text: "Coming soon", kind: "bed", open: false },
];

function ModeCard({ mode, i, ready, onOpen }: { mode: Mode; i: number; ready: boolean; onOpen: (r: DOMRect) => void }) {
  const card = useRef<HTMLButtonElement>(null);
  const [nudge, setNudge] = useState(0);
  return (
    <motion.button
      ref={card}
      type="button"
      aria-disabled={!mode.open}
      onClick={() => (mode.open ? onOpen(card.current!.getBoundingClientRect()) : setNudge((n) => n + 1))}
      initial={{ opacity: 0, y: 90 }}
      animate={ready ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.9, ease: EASE, delay: 0.25 + i * 0.09 }}
      className={`group relative flex min-h-[190px] overflow-hidden rounded-[28px] text-left outline-offset-4 md:min-h-0 md:rounded-[36px] ${mode.open ? "min-h-[340px] bg-[#1f6fff] md:flex-[1.7]" : "cursor-not-allowed bg-card md:flex-1"}`}
    >
      <Object3D
        kind={mode.kind}
        area={card}
        spin={nudge}
        className={mode.open ? "absolute inset-x-0 top-0 h-[68%] w-full md:top-[-3%] md:h-[82%]" : "absolute right-0 top-0 h-full w-[52%] md:inset-x-0 md:top-[2%] md:h-[72%] md:w-full"}
      />
      <span className="relative mt-auto flex w-full items-end justify-between gap-4 p-6 md:p-8">
        <span>
          <span className={`block font-extrabold leading-none tracking-[-0.045em] ${mode.open ? "text-[44px] lg:text-[72px]" : "text-[32px] text-[#a5a5ae] lg:text-[44px]"}`}>{mode.name}</span>
          <span className={`mt-3 flex items-center gap-2 text-[16px] font-medium ${mode.open ? "text-white/85" : "text-soft"}`}>
            {!mode.open && <Lock size={15} strokeWidth={2.5} />}
            {mode.text}
          </span>
        </span>
        {mode.open && (
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-white text-black transition-transform duration-500 ease-out group-hover:scale-110 md:h-16 md:w-16">
            <ArrowRight className="transition-transform duration-500 ease-out group-hover:translate-x-0.5" />
          </span>
        )}
      </span>
    </motion.button>
  );
}

export default function Picker({ ready, onOpen }: { ready: boolean; onOpen: (r: DOMRect) => void }) {
  return (
    <div className="flex min-h-[100svh] flex-col px-4 pb-4 md:h-[100svh] md:px-8 md:pb-8">
      <motion.header className="flex h-[84px] shrink-0 items-center justify-between md:h-[104px]" initial={{ opacity: 0 }} animate={ready ? { opacity: 1 } : {}} transition={{ duration: 0.6, delay: 0.15 }}>
        <img src="/art/logo.png" alt="ValeSMP" width={134} height={68} className="pixel" />
        <a href={DISCORD} target="_blank" rel="noreferrer" className="pill pill-dark">Discord</a>
      </motion.header>
      <h1 className="overflow-hidden pb-6 pt-2 text-[40px] font-extrabold leading-[1.05] tracking-[-0.045em] md:pb-8 md:text-[64px]">
        <motion.span className="block" initial={{ y: "110%" }} animate={ready ? { y: 0 } : {}} transition={{ duration: 0.9, ease: EASE, delay: 0.12 }}>
          Pick your gamemode
        </motion.span>
      </h1>
      <div className="flex flex-1 flex-col gap-4 md:min-h-[380px] md:flex-row md:gap-5">
        {MODES.map((m, i) => (
          <ModeCard key={m.id} mode={m} i={i} ready={ready} onOpen={onOpen} />
        ))}
      </div>
    </div>
  );
}
