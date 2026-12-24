import { SALE, type Item } from "@/lib/catalog";
import { useShop } from "@/lib/shop";

export function Off({ className = "" }: { className?: string }) {
  return <span className={`inline-flex h-7 items-center whitespace-nowrap rounded-full bg-[#ffc928] px-2.5 text-[15px] font-extrabold leading-none tracking-[-0.02em] text-black ${className}`}>{`\u2212${SALE.percent}%`}</span>;
}

export default function Before({ item, quantity = 1, className = "" }: { item: Item; quantity?: number; className?: string }) {
  const { price } = useShop();
  if (!item.before) return null;
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <s className="text-[20px] font-semibold leading-none tracking-[-0.03em] text-soft decoration-2">{price(item.before, quantity)}</s>
      <Off />
    </span>
  );
}
