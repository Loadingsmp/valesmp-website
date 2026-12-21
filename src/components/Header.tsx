import { useEffect, useState } from "react";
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
  const [pop, setPop] = useState(false);

  useEffect(() => {
    if (!bump) return;
    setPop(true);
    const t = setTimeout(() => setPop(false), 600);
    return () => clearTimeout(t);
  }, [bump]);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b-2 border-black bg-[#171b26]">
      <div className="container flex h-[76px] items-center gap-6">
        <a href="#top" className="shrink-0" aria-label="ValeSMP store home">
          <img src="/art/logo.png" alt="ValeSMP" width={134} height={68} className="h-[68px] w-[134px]" />
        </a>
        <nav className="hidden items-center gap-6 md:flex">
          {LINKS.map(([label, href]) => (
            <a key={href} href={href} className="sh text-[24px] text-ink-100 hover:text-au-light">
              {label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <CopyIp className="hidden lg:inline-flex" />
          <button onClick={() => setOpen(true)} className={`mc-btn ${count > 0 ? "gold" : ""} ${pop ? "on" : ""}`} aria-label={`Cart, ${count} items`}>
            Cart{count > 0 ? ` (${count > 99 ? "99+" : count})` : ""}
          </button>
        </div>
      </div>
    </header>
  );
}
