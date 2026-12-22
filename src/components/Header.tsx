import { useEffect, useState } from "react";
import { motion, useAnimationControls } from "framer-motion";
import { ChevronLeft, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useShop, type Word } from "@/lib/shop";
import { Roll } from "./Motion";
import Tools from "./Tools";

const LINKS: Word[] = ["ranks", "keys", "spawners", "help"];

export default function Header({ onBack }: { onBack: () => void }) {
  const { count, setOpen, bump } = useCart();
  const { t } = useShop();
  const [at, setAt] = useState("");
  const [clear, setClear] = useState(true);
  const pop = useAnimationControls();

  useEffect(() => {
    if (bump) pop.start({ scale: [1, 1.16, 0.96, 1], transition: { duration: 0.5, delay: 0.55 } });
  }, [bump, pop]);

  useEffect(() => {
    const look = () => {
      const line = innerHeight * 0.4;
      const now = LINKS.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < line).pop();
      setAt(now || "");
      setClear((document.getElementById("top")?.getBoundingClientRect().bottom ?? 0) > 90);
    };
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, []);

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${clear ? "bg-transparent" : "bg-page"}`}>
      <div className="wrap flex h-[76px] items-center justify-between gap-3">
        <div className="flex flex-1 items-center">
          <button onClick={onBack} className="group flex items-center gap-1 rounded-full" aria-label={t("modes")}>
            <ChevronLeft size={22} strokeWidth={2.4} className="transition duration-300 group-hover:-translate-x-1" />
            <img src="/art/logo.png" alt="ValeSMP" width={134} height={68} className="pixel h-auto w-[96px] sm:w-[134px]" />
          </button>
        </div>
        <nav className={`hidden rounded-full p-1 transition-colors duration-300 xl:flex ${clear ? "bg-black/20" : "bg-card"}`}>
          {LINKS.map((id) => (
            <a key={id} href={`#${id}`} className="relative rounded-full px-5 py-2.5 text-[15px] font-semibold">
              {at === id && <motion.span layoutId="nav" className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
              <span className={`relative transition-colors duration-200 ${at === id ? "text-black" : clear ? "text-white" : "text-soft hover:text-white"}`}>{t(id)}</span>
            </a>
          ))}
        </nav>
        <div className="flex flex-1 justify-end gap-2">
          <Tools clear={clear} />
          <motion.button data-cart animate={pop} onClick={() => setOpen(true)} className="pill pill-white px-4 sm:px-5" aria-label={`${t("cart")}, ${count}`}>
            <ShoppingBag size={18} strokeWidth={2.4} />
            <Roll value={String(count)} />
          </motion.button>
        </div>
      </div>
    </header>
  );
}
