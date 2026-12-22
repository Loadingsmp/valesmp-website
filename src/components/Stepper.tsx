import { Minus, Plus } from "lucide-react";
import { Roll } from "./Motion";

export default function Stepper({ value, max, onChange, label, tone = "dark" }: { value: number; max: number; onChange: (v: number) => void; label: string; tone?: "dark" | "tint" }) {
  const b = `grid h-9 w-9 place-items-center rounded-full transition duration-200 active:scale-90 disabled:opacity-30 ${tone === "tint" ? "hover:bg-black/15" : "hover:bg-[#34343b]"}`;
  return (
    <div className={`flex h-12 shrink-0 items-center rounded-full px-1.5 ${tone === "tint" ? "bg-black/15" : "bg-lift"}`} role="group" aria-label={label}>
      <button type="button" className={b} disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label="Less"><Minus size={16} strokeWidth={2.6} /></button>
      <span className="flex min-w-8 justify-center text-[16px] font-semibold"><Roll value={String(value)} /></span>
      <button type="button" className={b} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="More"><Plus size={16} strokeWidth={2.6} /></button>
    </div>
  );
}
