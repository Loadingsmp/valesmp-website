import type { Item } from "@/lib/catalog";

export default function MobIcon({ item, scale = "(var(--s) + 1)" }: { item: Item; scale?: string }) {
  return (
    <div className="relative shrink-0" style={{ width: `calc(20px * ${scale})`, height: `calc(20px * ${scale})` }}>
      <img src="/art/cage.png" alt="" className="absolute inset-0 h-full w-full" />
      <img
        src={`https://mc-heads.net/avatar/${item.head}/8`}
        alt=""
        loading="lazy"
        className="absolute"
        style={{ left: `calc(6px * ${scale})`, top: `calc(6px * ${scale})`, width: `calc(8px * ${scale})`, height: `calc(8px * ${scale})` }}
      />
    </div>
  );
}
