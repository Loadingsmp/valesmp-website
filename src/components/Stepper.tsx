export default function Stepper({ value, min = 1, max, onChange, label }: { value: number; min?: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label}>
      <button type="button" className="mc-sq sh text-[24px]" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="Less">-</button>
      <input
        value={value}
        inputMode="numeric"
        aria-label={label}
        onChange={(e) => {
          const n = parseInt(e.target.value.replace(/\D/g, "") || "0", 10);
          onChange(Math.max(min, Math.min(max, n || min)));
        }}
        className="slot sh h-[calc(14px*var(--s))] w-[calc(16px*var(--s))] text-center text-[24px] text-ink-100 outline-none"
      />
      <button type="button" className="mc-sq sh text-[24px]" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="More">+</button>
    </div>
  );
}
