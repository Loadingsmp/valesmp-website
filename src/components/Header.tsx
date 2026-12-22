import { useEffect, useState } from "react";
import { motion, useAnimationControls } from "framer-motion";
import { ChevronLeft, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { Roll } from "./Motion";

const LINKS = [["Ranks", "ranks"], ["Keys", "keys"], ["Spawners", "spawners"], ["Help", "help"]];

export default function Header({ onBack }: { onBack: () => void }) {
  const { count, setOpen, bump } = useCart();
  const [at, setAt] = useState("");
  const pop = useAnimationControls();

  useEffect(() => {
    if (bump) pop.start({ scale: [1, 1.16, 0.96, 1], transition: { duration: 0.5, delay: 0.55 } });
  }, [bump, pop]);

  useEffect(() => {
    const look = () => {
      const line = innerHeight * 0.4;
      const now = LINKS.map(([, id]) => id).filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < line).pop();
      setAt(now || "");
    };
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-page">
      <div className="wrap flex h-[76px] items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-4">
          <button onClick={onBack} className="group flex items-center gap-1 rounded-full" aria-label="Back to the gamemodes">
            <ChevronLeft size={22} strokeWidth={2.4} className="text-soft transition duration-300 group-hover:-translate-x-1 group-hover:text-white" />
            <img src="/art/logo.png" alt="ValeSMP" width={134} height={68} className="pixel" />
          </button>
        </div>
        <nav className="hidden rounded-full bg-card p-1 lg:flex">
          {LINKS.map(([label, id]) => (
            <a key={id} href={`#${id}`} className="relative rounded-full px-5 py-2.5 text-[15px] font-semibold">
              {at === id && <motion.span layoutId="nav" className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
              <span className={`relative transition-colors duration-200 ${at === id ? "text-black" : "text-soft hover:text-white"}`}>{label}</span>
            </a>
          ))}
        </nav>
        <div className="flex flex-1 justify-end">
          <motion.button data-cart animate={pop} onClick={() => setOpen(true)} className="pill pill-white px-5" aria-label={`Cart, ${count} items`}>
            <ShoppingBag size={18} strokeWidth={2.4} />
            <Roll value={String(count)} />
          </motion.button>
        </div>
      </div>
    </header>
  );
}
