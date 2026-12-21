import { useMemo, useState } from "react";
import { SPAWNERS, compact, usd, type Item } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import SectionHead from "./SectionHead";
import Stepper from "./Stepper";
import MobIcon from "./MobIcon";

const TOP = Math.max(...SPAWNERS.map((s) => s.perHour || 0));
const SORTS = [
  ["earn", "Best earners"],
  ["cheap", "Cheapest"],
  ["name", "A to Z"],
] as const;

function SpawnerCard({ item }: { item: Item }) {
  const { add } = useCart();
  const [packs, setPacks] = useState(1);
  const share = Math.sqrt((item.perHour || 0) / TOP);
  return (
    <article className="panel flex flex-col">
      <div className="flex items-start gap-4">
        <MobIcon item={item} />
        <div className="min-w-0 pt-1">
          <h3 className="sh text-[24px] leading-none text-ink-100">{item.short}</h3>
          <p className="sh mt-1 text-[16px] leading-snug text-ink-300">{item.drops}</p>
        </div>
      </div>
      <div className="mt-auto pt-5">
        <div className="sh mb-2 flex items-baseline justify-between font-px text-[16px] uppercase">
          <span className="text-ink-400">Earns</span>
          <span className="text-em-light">{compact(item.perHour || 0)} / hour</span>
        </div>
        <div className="bar"><span style={{ width: `${Math.max(5, share * 100)}%` }} /></div>
      </div>
      <div className="mt-5 flex items-center justify-between gap-3">
        <div className="leading-none">
          <span className="sh block text-[32px] text-ink-100">{usd(item.cents * packs)}</span>
          <span className="sh mt-1 block font-px text-[16px] uppercase text-ink-400">{packs * item.unit} spawners</span>
        </div>
        <Stepper value={packs} max={item.max} onChange={setPacks} label={`Packs of 10 ${item.name}s`} />
      </div>
      <button className="mc-btn mt-5 w-full" onClick={() => { add(item, packs); setPacks(1); }}>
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
    <section className="container py-16">
      <SectionHead
        id="spawners"
        title="Spawners that"
        accent="pay"
        sub="Packs of 10, stackable. One spawner makes about 310 mobs an hour; the bar shows their drops at /sell prices."
      />
      <div className="mb-8 flex flex-wrap justify-center gap-3">
        {SORTS.map(([id, label]) => (
          <button key={id} onClick={() => setSort(id)} className={`mc-btn ${sort === id ? "on" : ""}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((s) => (
          <SpawnerCard key={s.id} item={s} />
        ))}
      </div>
    </section>
  );
}
