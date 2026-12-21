import { RANKS, usd, type Item } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import SectionHead from "./SectionHead";

export const GEM: Record<string, string> = { "rank-premium": "diamond", "rank-ultimate": "ruby", "rank-eternal": "amethyst", "rank-vale": "emerald" };

function RankCard({ item }: { item: Item }) {
  const { add, setOpen, lines } = useCart();
  const top = item.tier === 4;
  const inCart = lines.some((l) => l.item.id === item.id);
  return (
    <article className={`panel flex flex-col ${top ? "panel-gold" : ""}`}>
      <div className="flex items-center gap-4">
        <div className="slot grid h-[calc(22px*var(--s))] w-[calc(22px*var(--s))] shrink-0 place-items-center">
          <img src={`/art/rank_${GEM[item.id]}.png`} alt="" className="w-[calc(16px*var(--s))]" />
        </div>
        <div>
          <h3 className="sh text-[32px] leading-none" style={{ color: item.colour }}>{item.short}</h3>
          {top ? (
            <span className="sh mt-1.5 block font-px text-[16px] uppercase text-au-light">Top rank</span>
          ) : (
            <span className="sh mt-1.5 block font-px text-[16px] uppercase text-ink-400">Tier {item.tier}</span>
          )}
        </div>
      </div>
      <div className="mt-5 flex items-baseline gap-2">
        <span className="sh text-[32px] leading-none text-ink-100">{usd(item.cents)}</span>
        <span className="sh font-px text-[16px] uppercase text-ink-400">once, forever</span>
      </div>
      <ul className="mt-5 flex-1 space-y-2">
        {item.perks?.map((p) => (
          <li key={p} className="sh flex items-start gap-3 text-[16px] leading-snug text-ink-200">
            <span className="mt-[0.4em] h-[calc(2px*var(--s))] w-[calc(2px*var(--s))] shrink-0" style={{ background: item.colour }} />
            {p}
          </li>
        ))}
      </ul>
      <button
        className={`mc-btn mt-6 w-full ${top ? "gold" : ""}`}
        onClick={() => {
          if (!inCart) add(item, 1);
          setOpen(true);
        }}
      >
        {inCart ? "In your cart" : `Get ${item.short}`}
      </button>
    </article>
  );
}

export default function Ranks() {
  return (
    <section className="container py-16">
      <SectionHead id="ranks" title="Choose your" accent="rank" sub="Permanent. Every rank keeps all perks of the ranks below it." />
      <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {RANKS.map((r) => (
          <RankCard key={r.id} item={r} />
        ))}
      </div>
    </section>
  );
}
