import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { DISCORD } from "@/lib/links";
import { EASE, Rise, Words } from "./Motion";

const QA = [
  ["When do I get my items?", "Within a few seconds when you are on spawn or in the survival world. If you are offline or in the lobby, the order waits and arrives as soon as you join spawn or the survival world."],
  ["How long does a rank last?", "30 days. It does not renew by itself and nothing is charged again. If you buy the same rank before it ends, the 30 days are added to what you have left."],
  ["I play on Bedrock. What name do I enter?", "Your name as the server shows it, with the dot in front, for example .Steve. Java players enter their name without a dot."],
  ["My inventory is full.", "Spawners wait until you have enough free slots. The server tells you how many to free, then delivers right away. Ranks and keys never need space."],
  ["How can I pay?", "With PayPal, or with a debit or credit card through PayPal's checkout where PayPal offers it. Prices are in US dollars."],
  ["Something went wrong with my order.", "Open a ticket on our Discord with your Minecraft name and the PayPal order number from your receipt."],
];

export default function Faq() {
  const [open, setOpen] = useState(-1);
  return (
    <section id="help" className="wrap grid gap-10 py-16 md:py-28 lg:grid-cols-[1fr_1.5fr]">
      <div>
        <h2 className="title"><Words text="Help" /></h2>
        <a href={DISCORD} target="_blank" rel="noreferrer" className="pill pill-dark mt-7 h-14">Ask on Discord</a>
      </div>
      <Rise>
        {QA.map(([q, a], i) => (
          <div key={q} className="border-b border-line first:border-t">
            <button className="flex w-full items-center justify-between gap-6 py-6 text-left text-[20px] font-semibold tracking-[-0.02em] md:text-[24px]" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
              {q}
              <motion.span animate={{ rotate: open === i ? 135 : 0 }} transition={{ duration: 0.4, ease: EASE }} className="shrink-0"><Plus size={24} strokeWidth={2.4} /></motion.span>
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.div className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}>
                  <p className="max-w-[60ch] pb-7 text-[17px] leading-relaxed text-soft">{a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </Rise>
    </section>
  );
}
