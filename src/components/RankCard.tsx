import { useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "framer-motion";
import type { Item } from "@/lib/catalog";

export const GEM: Record<string, string> = { "rank-premium": "diamond", "rank-ultimate": "ruby", "rank-eternal": "amethyst", "rank-vale": "emerald" };

export default function RankCard({ item, name, live = true }: { item: Item; name: string; live?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 160, damping: 18 });
  const sy = useSpring(y, { stiffness: 160, damping: 18 });
  const rx = useTransform(sy, [-1, 1], [13, -13]);
  const ry = useTransform(sx, [-1, 1], [-17, 17]);
  const gx = useTransform(sx, [-1, 1], [0, 100]);
  const gy = useTransform(sy, [-1, 1], [0, 100]);
  const shine = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.2), rgba(255,255,255,0) 55%)`;
  const artX = useTransform(sx, [-1, 1], [14, -14]);
  const artY = useTransform(sy, [-1, 1], [10, -10]);
  return (
    <div
      ref={ref}
      style={{ perspective: 1100 }}
      onPointerMove={(e) => {
        if (!live || e.pointerType === "touch") return;
        const r = ref.current!.getBoundingClientRect();
        x.set(((e.clientX - r.left) / r.width - 0.5) * 2);
        y.set(((e.clientY - r.top) / r.height - 0.5) * 2);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      <motion.div style={{ rotateX: rx, rotateY: ry, background: item.deep }} className="relative aspect-[1.586] w-full overflow-hidden rounded-[5%/8%] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.75),inset_0_1.5px_0_rgba(255,255,255,0.45),inset_0_-2px_0_rgba(0,0,0,0.25)]">
        <motion.div style={{ x: artX, y: artY }} className="absolute inset-y-0 right-[3%] flex w-[48%] items-center">
          <img src={`/art/rank_${GEM[item.id]}.png`} alt="" className="pixel w-full" />
        </motion.div>
        <div className="absolute inset-0 flex flex-col justify-between p-[6%]">
          <span className="text-[clamp(26px,7.4cqw,46px)] font-extrabold leading-none tracking-[-0.045em]">{item.short}</span>
          <span>
            <span className="block text-[13px] font-medium text-white/75">ValeSMP rank</span>
            <span className="mt-1 block truncate text-[clamp(16px,4cqw,22px)] font-semibold">{name || "Your name"}</span>
          </span>
        </div>
        <motion.div className="absolute inset-0" style={{ background: shine }} />
      </motion.div>
    </div>
  );
}
