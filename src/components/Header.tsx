import { useEffect, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import CopyIp from "./CopyIp";

const LINKS = [
  ["Ranks", "#ranks"],
  ["Spawners", "#spawners"],
  ["Keys", "#keys"],
  ["Help", "#help"],
];

export default function Header() {
  const { count, setOpen, bump } = useCart();
  const [solid, setSolid] = useState(false);
  const [pop, setPop] = useState(false);

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    if (!bump) return;
    setPop(true);
    const t = setTimeout(() => setPop(false), 450);
    return () => clearTimeout(t);
  }, [bump]);

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${solid ? "border-b border-white/5 bg-night-950/80 backdrop-blur-xl" : ""}`}>
      <div className="container flex h-[72px] items-center gap-6">
        <a href="#top" className="flex shrink-0 items-center" aria-label="ValeSMP store home">
          <img src="/brand/logo.webp" alt="ValeSMP" className="h-10 w-auto drop-shadow-[0_4px_12px_rgba(43,224,28,0.35)]" />
        </a>
        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map(([label, href]) => (
            <a key={href} href={href} className="rounded-md px-3 py-2 font-display text-[15px] font-semibold text-frost-200 transition-colors hover:bg-white/5 hover:text-white">
              {label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden sm:block">
            <CopyIp compact />
          </div>
          <button onClick={() => setOpen(true)} className={`btn btn-leaf relative !px-3.5 ${pop ? "scale-110" : ""}`} aria-label={`Cart, ${count} items`}>
            <ShoppingBag size={18} strokeWidth={2.5} />
            <span className="hidden sm:inline">Cart</span>
            {count > 0 && (
              <span className="absolute -right-2 -top-2 grid h-6 min-w-6 place-items-center rounded-full border-2 border-night-950 bg-gold-500 px-1 font-pixel text-[11px] text-gold-900">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
