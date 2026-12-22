import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { useCart } from "@/lib/cart";
import { EASE, Rise, Words } from "./Motion";

const STEPS = [
  ["Enter your name", "The one you play with. No password, no account."],
  ["Pay with PayPal or card", "Prices are in US dollars."],
  ["Look at your screen", "Online or not, your order finds you. If you are offline, it arrives when you join."],
];

function Snow() {
  return (
    <>
      {Array.from({ length: 26 }, (_, i) => (
        <motion.span
          key={i}
          className="absolute top-0 bg-white"
          style={{ left: `${(i * 37) % 100}%`, width: i % 4 ? 3 : 6, height: i % 4 ? 3 : 6, opacity: i % 4 ? 0.6 : 1 }}
          animate={{ y: [-12, 560], x: [0, i % 2 ? 24 : -24] }}
          transition={{ duration: 7 + (i % 5), repeat: Infinity, ease: "linear", delay: -((i * 1.3) % 9) }}
        />
      ))}
    </>
  );
}

export default function Delivery() {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { amount: 0.4 });
  const { name } = useCart();
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!seen) return setOn(false);
    let t: ReturnType<typeof setTimeout>;
    const cycle = (show: boolean) => {
      setOn(show);
      t = setTimeout(() => cycle(!show), show ? 4600 : 1100);
    };
    t = setTimeout(() => cycle(true), 500);
    return () => clearTimeout(t);
  }, [seen]);
  return (
    <section className="wrap py-16 md:py-28">
      <div className="grid gap-4 md:gap-5 lg:grid-cols-[1fr_1.25fr]">
        <Rise className="flex flex-col rounded-[32px] bg-white p-7 text-black md:rounded-[44px] md:p-11">
          <h2 className="text-[40px] font-extrabold leading-[1.02] tracking-[-0.045em] md:text-[56px]"><Words text="Pay, then play" /></h2>
          <ol className="mt-10 flex flex-1 flex-col justify-end gap-6">
            {STEPS.map(([t, d]) => (
              <li key={t} className="border-t-2 border-black pt-4">
                <span className="block text-[20px] font-extrabold tracking-[-0.025em]">{t}</span>
                <span className="mt-1 block text-[16px] leading-snug text-[#5b5b64]">{d}</span>
              </li>
            ))}
          </ol>
        </Rise>
        <Rise delay={0.1} className="h-full">
          <div ref={box} className="relative h-[460px] overflow-hidden rounded-[32px] bg-[#27408f] md:rounded-[44px] lg:h-full lg:min-h-[600px]">
            <Snow />
            <img src="/art/trees.png" alt="" className="pixel absolute bottom-[42px] left-1/2 w-[360px] max-w-none -translate-x-1/2 opacity-90" />
            <img src="/art/creeper.png" alt="" className="pixel absolute bottom-[48px] left-[4%] w-[132px] md:w-[198px]" />
            <img src="/art/fox.png" alt="" className="pixel absolute bottom-[48px] right-[4%] w-[132px] md:w-[198px]" />
            <div className="absolute inset-x-0 bottom-0 h-[66px]" style={{ backgroundImage: "url(/art/ground.png)", backgroundSize: "480px 66px", imageRendering: "pixelated" }} />
            <AnimatePresence>
              {on && (
                <motion.div key="title" className="absolute inset-x-0 top-[8%] md:top-[13%] flex flex-col items-center text-center" exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                  <motion.img src="/brand/gift.png" alt="" className="pixel w-16 md:w-24" initial={{ y: -160, rotate: -20 }} animate={{ y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 190, damping: 11 }} />
                  <motion.span className="mt-3 font-px text-[48px] leading-none text-[#ffd84a] md:text-[80px]" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.25 }}>THANK YOU</motion.span>
                  <motion.span className="mt-0.5 font-px text-[16px] md:text-[32px]" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, ease: EASE }}>for your purchase</motion.span>
                </motion.div>
              )}
              {on && (
                <motion.span key="chat" className="absolute bottom-3 left-3 bg-black/75 px-3 py-1.5 font-px text-[16px] md:left-5 md:text-[24px]" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.9, duration: 0.5, ease: EASE }} exit={{ opacity: 0 }}>
                  <span className="text-[#ffd84a]">STORE</span> <span className="text-[#b9bcc6]">&gt;</span> {name.trim() ? `${name.trim()}, you` : "You"} received 100x Panda Spawner
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </Rise>
      </div>
    </section>
  );
}
