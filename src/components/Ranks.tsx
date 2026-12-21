import { Check, Crown } from "lucide-react";
import { RANKS, usd, type Item } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import SectionHead from "./SectionHead";

function RankCard({ item }: { item: Item }) {
  const { add, setOpen, lines } = useCart();
  const top = item.tier === 4;
  const owned = lines.some((l) => l.item.id === item.id);
  const c = item.colour || "#71f521";
  return (
    <article
      className={`card card-hover flex flex-col overflow-hidden ${top ? "lg:-translate-y-3 lg:hover:-translate-y-5" : ""}`}
      style={top ? { borderColor: "rgba(113,245,33,0.45)", boxShadow: "0 30px 70px -30px rgba(43,224,28,0.55), inset 0 1px 0 rgba(255,255,255,0.08)" } : undefined}
    >
      <div className="h-1.5" style={{ background: `linear-gradient(90deg, transparent, ${c}, transparent)` }} />
      {top && (
        <span className="absolute right-4 top-5 inline-flex items-center gap-1 rounded-full bg-gold-500 px-2.5 py-1 font-pixel text-[10px] uppercase text-gold-900">
          <Crown size={12} /> Top rank
        </span>
      )}
      <div className="p-6 pb-0">
        <span className="font-pixel text-[13px] uppercase tracking-widest" style={{ color: c }}>Tier {item.tier}</span>
        <h3 className="mt-2 font-pixel text-[28px] font-bold uppercase leading-none" style={{ color: c, textShadow: `0 0 24px ${c}55` }}>
          {item.short}
        </h3>
        <div className="mt-5 flex items-end gap-2">
          <span className="font-display text-4xl font-black">{usd(item.cents)}</span>
          <span className="mb-1.5 text-sm text-frost-400">once, forever</span>
        </div>
      </div>
      <ul className="mt-6 flex-1 space-y-2.5 px-6">
        {item.perks?.map((p) => (
          <li key={p} className="flex items-start gap-2.5 text-[15px] text-frost-200">
            <Check size={17} className="mt-0.5 shrink-0" style={{ color: c }} strokeWidth={3} />
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <div className="p-6">
        <button
          className={`btn w-full ${top ? "btn-gold" : "btn-leaf"}`}
          onClick={() => {
            if (!owned) add(item, 1);
            setOpen(true);
          }}
        >
          {owned ? "In your cart" : `Get ${item.short}`}
        </button>
      </div>
    </article>
  );
}

export default function Ranks() {
  return (
    <section className="container py-20">
      <SectionHead id="ranks" eyebrow="Ranks" title="Choose your rank">
        Every rank is permanent and includes everything of the ranks below it. Perks work on spawn and in the survival world.
      </SectionHead>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {RANKS.map((r) => (
          <RankCard key={r.id} item={r} />
        ))}
      </div>
    </section>
  );
}
