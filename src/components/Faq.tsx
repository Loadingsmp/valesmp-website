import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { DISCORD } from "@/lib/links";
import { useShop, type Word } from "@/lib/shop";
import { EASE, Rise, Words } from "./Motion";

const QA: [Word, Word][] = [["q1", "a1"], ["q2", "a2"], ["q3", "a3"], ["q4", "a4"], ["q5", "a5"], ["q6", "a6"]];

export default function Faq() {
  const { t } = useShop();
  const [open, setOpen] = useState(-1);
  return (
    <section id="help" className="wrap grid gap-10 py-16 md:py-28 lg:grid-cols-[1fr_1.5fr]">
      <div>
        <h2 className="title"><Words text={t("help")} /></h2>
        <a href={DISCORD} target="_blank" rel="noreferrer" className="pill pill-dark mt-7 h-14">{t("discord")}</a>
      </div>
      <Rise>
        {QA.map(([q, a], i) => (
          <div key={q} className="border-b border-line first:border-t">
            <button className="flex w-full items-center justify-between gap-6 py-6 text-left text-[20px] font-semibold tracking-[-0.02em] md:text-[24px]" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
              {t(q)}
              <motion.span animate={{ rotate: open === i ? 135 : 0 }} transition={{ duration: 0.4, ease: EASE }} className="shrink-0"><Plus size={24} strokeWidth={2.4} /></motion.span>
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.div className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}>
                  <p className="max-w-[60ch] pb-7 text-[17px] leading-relaxed text-soft">{t(a)}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </Rise>
    </section>
  );
}
