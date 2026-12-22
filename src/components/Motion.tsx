import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useInView } from "framer-motion";

export const EASE = [0.22, 1, 0.36, 1] as const;

export function Rise({ children, delay = 0, className = "", y = 48 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -8% 0px" }} transition={{ duration: 0.85, ease: EASE, delay }}>
      {children}
    </motion.div>
  );
}

export function Words({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((w, i) => (
          <span key={i} className="-mb-[0.18em] inline-block overflow-hidden pb-[0.18em] align-bottom">
            <motion.span className="inline-block" initial={{ y: "115%" }} whileInView={{ y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE, delay: delay + i * 0.06 }}>
              {w}
              {"\u00a0"}
            </motion.span>
          </span>
        ))}
      </span>
    </>
  );
}

export function Roll({ value, className = "" }: { value: string; className?: string }) {
  const chars = [...value];
  return (
    <span className={`inline-flex tabular-nums ${className}`} aria-label={value}>
      {chars.map((c, i) => (
        <span key={`${chars.length - i}${/\d/.test(c) ? "" : c}`} aria-hidden className="relative inline-block overflow-hidden whitespace-pre">
          {/\d/.test(c) ? (
            <>
              <span className="invisible">{c}</span>
              <span className="roll absolute inset-x-0 top-0 flex flex-col" style={{ transform: `translateY(${-Number(c) * 10}%)`, transitionDelay: `${(chars.length - i) * 18}ms` }}>
                {"0123456789".split("").map((d) => <span key={d}>{d}</span>)}
              </span>
            </>
          ) : c}
        </span>
      ))}
    </span>
  );
}

export function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const from = useRef(0);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const a = animate(from.current, to, { duration: 0.8, ease: EASE, onUpdate: (v) => setN(Math.round(v)) });
    from.current = to;
    return () => a.stop();
  }, [seen, to]);
  return <span ref={ref} className="tabular-nums">{n}</span>;
}
