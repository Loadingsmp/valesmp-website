import { useEffect, type ReactNode } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { useShop } from "@/lib/shop";
import { EASE } from "./Motion";

export default function Sheet({ title, wide = false, onClose, children }: { title: string; wide?: boolean; onClose: () => void; children: ReactNode }) {
  const { t } = useShop();
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      onClose();
    };
    document.addEventListener("keydown", esc, true);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc, true);
      document.body.style.overflow = before;
    };
  }, [onClose]);
  return (
    <motion.div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center md:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <motion.div
        role="dialog"
        aria-modal
        aria-label={title}
        className={`relative max-h-[94svh] w-full overflow-y-auto overscroll-contain rounded-t-[32px] bg-card md:rounded-[40px] ${wide ? "md:max-w-[900px]" : "md:max-w-[760px]"}`}
        initial={{ y: 80, scale: 0.97 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 60, scale: 0.98 }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        <button onClick={onClose} className="absolute right-5 top-5 z-10 grid h-11 w-11 place-items-center rounded-full bg-lift transition duration-300 hover:rotate-90 hover:bg-[#2d2d34]" aria-label={t("close")}>
          <X size={20} strokeWidth={2.6} />
        </button>
        {children}
      </motion.div>
    </motion.div>
  );
}
