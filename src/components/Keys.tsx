import { useState } from "react";
import { KEYS, usd, type Item } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import SectionHead from "./SectionHead";
import Stepper from "./Stepper";

export function keyIcon(item: Item) {
  return `/brand/keys/${(item.crate || "").replace("-crate", "")}.png`;
}

function KeyCard({ item }: { item: Item }) {
  const { add } = useCart();
  const [n, setN] = useState(1);
  return (
    <article className="panel flex flex-col">
      <div className="flex items-center gap-4">
        <div className="slot grid h-[calc(22px*var(--s))] w-[calc(22px*var(--s))] shrink-0 place-items-center">
          <img src={keyIcon(item)} alt="" className="w-[calc(16px*var(--s))]" />
        </div>
        <h3 className="sh text-[24px] leading-none" style={{ color: item.colour }}>{item.short} key</h3>
      </div>
      <p className="sh mt-4 flex-1 text-[16px] leading-snug text-ink-300">{item.picks}</p>
      <div className="mt-5 flex items-center justify-between gap-3">
        <div className="leading-none">
          <span className="sh block text-[32px] text-ink-100">{usd(item.cents * n)}</span>
          <span className="sh mt-1 block font-px text-[16px] uppercase text-ink-400">{n * item.unit} {n * item.unit === 1 ? "key" : "keys"}</span>
        </div>
        <Stepper value={n} max={item.max} onChange={setN} label={`${item.name}s`} />
      </div>
      <button className="mc-btn mt-5 w-full" onClick={() => { add(item, n); setN(1); }}>
        Add to cart
      </button>
    </article>
  );
}

export default function Keys() {
  return (
    <section className="container py-16">
      <SectionHead id="keys" title="Crate" accent="keys" sub="They land on your /keys balance. Every crate lets you pick the reward you want." />
      <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {KEYS.map((k) => (
          <KeyCard key={k.id} item={k} />
        ))}
      </div>
    </section>
  );
}
