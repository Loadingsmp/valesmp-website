import { useMemo, useState } from "react";
import { SPAWNERS, compact, headUrl, usd, type Item } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import SectionHead from "./SectionHead";
import Stepper from "./Stepper";

const TOP = Math.max(...SPAWNERS.map((s) => s.perHour || 0));
const SORTS = [
  ["earn", "Most earnings"],
  ["cheap", "Lowest price"],
  ["name", "A to Z"],
] as const;

function SpawnerCard({ item }: { item: Item }) {
  const { add } = useCart();
  const [packs, setPacks] = useState(1);
  const share = Math.sqrt((item.perHour || 0) / TOP);
  return (
    <article className="card card-hover flex flex-col p-5">
      <div className="flex items-start gap-4">
        <div className="relative grid h-[76px] w-[76px] shrink-0 place-items-center rounded-xl bg-[radial-gradient(circle_at_50%_40%,rgba(113,245,33,0.18),transparent_70%)] ring-1 ring-white/5">
          <img src={headUrl(item, 64)} alt="" loading="lazy" className="h-14 w-14 drop-shadow-[0_8px_10px_rgba(0,0,0,0.6)]" />
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-lg font-bold leading-tight">{item.name}</h3>
          <p className="mt-1 text-sm text-frost-400">{item.drops}</p>
        </div>
      </div>
      <div className="mt-5">
        <div className="mb-1.5 flex items-baseline justify-between text-xs">
          <span className="text-frost-400">Earns per spawner</span>
          <span className="font-pixel text-[12px] text-leaf-300">{compact(item.perHour || 0)} / hour</span>
        </div>
        <div className="meter"><span style={{ width: `${Math.max(6, share * 100)}%` }} /></div>
      </div>
      <div className="mt-5 flex items-end justify-between">
        <div>
          <span className="font-display text-2xl font-black">{usd(item.cents * packs)}</span>
          <span className="ml-1.5 text-sm text-frost-400">for {packs * item.unit}</span>
        </div>
        <Stepper value={packs} max={item.max} onChange={setPacks} label={`Packs of 10 ${item.name}s`} />
      </div>
      <button className="btn btn-leaf mt-4 w-full" onClick={() => { add(item, packs); setPacks(1); }}>
        Add {packs * item.unit} to cart
      </button>
    </article>
  );
}

export default function Spawners() {
  const [sort, setSort] = useState<(typeof SORTS)[number][0]>("earn");
  const list = useMemo(() => {
    const l = [...SPAWNERS];
    if (sort === "earn") l.sort((a, b) => (b.perHour || 0) - (a.perHour || 0));
    if (sort === "cheap") l.sort((a, b) => a.cents - b.cents);
    if (sort === "name") l.sort((a, b) => a.name.localeCompare(b.name));
    return l;
  }, [sort]);
  return (
    <section className="relative py-20">
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,transparent,rgba(15,31,21,0.55)_20%,rgba(15,31,21,0.55)_80%,transparent)]" />
      <div className="container">
        <SectionHead id="spawners" eyebrow="Spawners" title="Spawners that pay for themselves">
          Sold in packs of 10 and stackable. Each price follows what the spawner really earns on ValeSMP: a spawner makes about 310 mobs an
          hour, and the figure shows their drops at today's <span className="font-pixel text-[12px] text-frost-200">/sell</span> prices.
        </SectionHead>
        <div className="mb-6 flex flex-wrap justify-center gap-2">
          {SORTS.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setSort(id)}
              className={`rounded-full px-4 py-1.5 font-display text-sm font-semibold transition-colors ${sort === id ? "bg-leaf-500 text-night-950" : "bg-white/5 text-frost-200 hover:bg-white/10"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((s) => (
            <SpawnerCard key={s.id} item={s} />
          ))}
        </div>
      </div>
    </section>
  );
}
