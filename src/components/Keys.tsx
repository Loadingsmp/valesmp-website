import { useState } from "react";
import { KEYS, usd, type Item } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import SectionHead from "./SectionHead";
import Stepper from "./Stepper";

function KeyCard({ item }: { item: Item }) {
  const { add } = useCart();
  const [n, setN] = useState(1);
  const c = item.colour || "#ffd24a";
  const icon = (item.crate || "").replace("-crate", "");
  return (
    <article className="group card card-hover flex flex-col p-5">
      <div className="relative mx-auto grid h-28 w-full place-items-center rounded-xl" style={{ background: `radial-gradient(circle at 50% 55%, ${c}33, transparent 68%)` }}>
        <img src={`/brand/keys/${icon}.png`} alt="" className="pixel h-20 w-20 rotate-[-28deg] drop-shadow-[0_10px_12px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:rotate-0" />
      </div>
      <h3 className="mt-4 font-pixel text-lg font-bold uppercase" style={{ color: c }}>{item.short} key</h3>
      <p className="mt-2 flex-1 text-sm text-frost-400">{item.picks}</p>
      <div className="mt-5 flex items-end justify-between">
        <div>
          <span className="font-display text-2xl font-black">{usd(item.cents * n)}</span>
          {item.unit > 1 && <span className="ml-1.5 text-sm text-frost-400">for {n * item.unit}</span>}
        </div>
        <Stepper value={n} max={item.max} onChange={setN} label={`${item.name}s`} />
      </div>
      <button className="btn btn-leaf mt-4 w-full" onClick={() => { add(item, n); setN(1); }}>
        Add {n * item.unit} {n * item.unit === 1 ? "key" : "keys"}
      </button>
    </article>
  );
}

export default function Keys() {
  return (
    <section className="container py-20">
      <SectionHead id="keys" eyebrow="Crate keys" title="Open the crates at spawn">
        Keys land on your <span className="font-pixel text-[12px] text-frost-200">/keys</span> balance. Every crate shows all its rewards and you choose the one you want.
      </SectionHead>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {KEYS.map((k) => (
          <KeyCard key={k.id} item={k} />
        ))}
      </div>
    </section>
  );
}
