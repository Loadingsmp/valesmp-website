import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useCart } from "@/lib/cart";
import { MIN_ORDER_CENTS, USERNAME, shown, usd } from "@/lib/catalog";
import { api, type Capture, type StoreConfig } from "@/lib/api";
import { loadPayPal } from "@/lib/paypal";
import Stepper from "./Stepper";
import { DISCORD } from "./Faq";
import MobIcon from "./MobIcon";
import { keyIcon } from "./Keys";
import { GEM } from "./Ranks";

function avatar(name: string) {
  const java = /^[A-Za-z0-9_]{3,16}$/.test(name);
  return `https://mc-heads.net/avatar/${java ? name : "MHF_Steve"}/64`;
}

function Pay({ name, onDone, onError }: { name: string; onDone: (c: Capture) => void; onError: (m: string) => void }) {
  const { lines } = useCart();
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "off" | "busy">("loading");
  const latest = useRef({ name, lines });
  latest.current = { name, lines };

  useEffect(() => {
    let alive = true;
    let buttons: { close?: () => Promise<void> } | null = null;
    (async () => {
      try {
        const cfg = await api<StoreConfig>("/api/config");
        if (!cfg.clientId) {
          if (alive) setState("off");
          return;
        }
        const paypal = await loadPayPal(cfg.clientId, cfg.currency);
        if (!alive || !box.current) return;
        const b = paypal.Buttons({
          style: { layout: "vertical", color: "gold", shape: "rect", label: "pay", height: 46 },
          createOrder: async () => {
            const { name: n, lines: l } = latest.current;
            const res = await api<{ id: string }>("/api/checkout", { name: n, lines: l.map((x) => ({ id: x.item.id, quantity: x.quantity })) });
            return res.id;
          },
          onApprove: async (data: { orderID: string }, actions: { restart?: () => void }) => {
            setState("busy");
            try {
              onDone(await api<Capture>("/api/capture", { id: data.orderID }));
            } catch (e) {
              const err = e as Error & { data?: { retry?: boolean } };
              setState("ready");
              onError(err.message);
              if (err.data?.retry) actions?.restart?.();
            }
          },
          onError: (e: unknown) => onError(e instanceof Error && e.message && !e.message.includes("Expected") ? e.message : "The payment could not start. Please check your cart and try again."),
        });
        buttons = b;
        box.current.innerHTML = "";
        await b.render(box.current);
        if (alive) setState("ready");
      } catch (e) {
        if (alive) {
          setState("off");
          onError((e as Error).message);
        }
      }
    })();
    return () => {
      alive = false;
      buttons?.close?.().catch(() => undefined);
    };
  }, [onDone, onError]);

  return (
    <div className="relative">
      {state === "loading" && (
        <div className="sh flex h-[110px] items-center justify-center text-ink-300">Loading PayPal...</div>
      )}
      {state === "off" && (
        <div className="slot sh p-4 text-[16px] text-au-light">Checkout is being set up right now. Please come back in a little while.</div>
      )}
      {state === "busy" && (
        <div className="sh absolute inset-0 z-10 flex items-center justify-center bg-slate-800/95 text-[16px] text-ink-100">Finishing your payment...</div>
      )}
      <div ref={box} className={state === "loading" || state === "off" ? "hidden" : "bg-[#f3f4f6] p-3"} />
    </div>
  );
}

export default function CartDrawer() {
  const { lines, total, set, remove, open, setOpen, name, setName, clear } = useCart();
  const [error, setError] = useState("");
  const [done, setDone] = useState<Capture | null>(null);
  const valid = USERNAME.test(name.trim());
  const enough = total >= MIN_ORDER_CENTS;
  const onError = useMemo(() => (m: string) => setError(m), []);
  const onDone = useMemo(() => (c: Capture) => { setError(""); setDone(c); clear(); }, [clear]);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <motion.aside
            role="dialog"
            aria-label="Your cart"
            className="absolute right-0 top-0 flex h-full w-full max-w-[480px] flex-col border-l-[3px] border-black bg-slate-800"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.2, ease: "easeOut" }}
          >
            <div className="flex items-center justify-between border-b-[3px] border-black bg-[#171b26] px-5 py-4">
              <h2 className="sh text-[32px] text-ink-100">Your <span className="text-au-light">cart</span></h2>
              <button onClick={() => setOpen(false)} className="mc-sq sh text-[24px]" aria-label="Close">x</button>
            </div>

            {done ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <img src="/brand/gift.png" alt="" className="w-[calc(16px*var(--s)*2)] animate-bob" />
                <h3 className="sh mt-6 text-[48px] text-em-light">THANK YOU</h3>
                <p className="sh font-px text-[16px] uppercase text-ink-300">for your purchase</p>
                {done.queued ? (
                  <p className="sh mt-5 text-[16px] text-ink-200">
                    <span className="text-au-light">{done.items?.join(", ")}</span> {done.items && done.items.length > 1 ? "are" : "is"} on the way to <span className="text-ink-100">{done.name}</span>. Join the server and it arrives within seconds.
                  </p>
                ) : (
                  <p className="sh mt-5 text-[16px] text-ink-200">{done.error}</p>
                )}
                <p className="sh mt-4 font-px text-[16px] uppercase text-ink-400">Order {done.order}</p>
                <button className="mc-btn gold mt-8" onClick={() => { setDone(null); setOpen(false); }}>Back to the store</button>
              </div>
            ) : lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <img src="/brand/gift.png" alt="" className="w-[calc(16px*var(--s))] opacity-60" />
                <p className="sh mt-4 text-[24px] text-ink-300">Your cart is empty.</p>
                <a href="#ranks" onClick={() => setOpen(false)} className="mc-btn mt-6">Open the store</a>
              </div>
            ) : (
              <>
                <ul className="flex-1 space-y-3 overflow-y-auto px-5 py-5">
                  {lines.map(({ item, quantity }) => (
                    <li key={item.id} className="slot flex items-center gap-3 p-3">
                      {item.category === "spawners" && <MobIcon item={item} scale="2" />}
                      {item.category === "keys" && <img src={keyIcon(item)} alt="" className="w-10 shrink-0" />}
                      {item.category === "ranks" && (
                        <img src={`/art/rank_${GEM[item.id]}.png`} alt="" className="w-10 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="sh truncate text-[16px] text-ink-100">{shown(item, quantity)}</p>
                        <p className="sh text-[16px] text-au-light">{usd(item.cents * quantity)}</p>
                      </div>
                      {item.max > 1 && <Stepper value={quantity} max={item.max} onChange={(v) => set(item.id, v)} label={item.name} />}
                      <button onClick={() => remove(item.id)} className="sh px-2 text-[24px] text-ink-400 hover:text-[#ff6a62]" aria-label={`Remove ${item.name}`}>x</button>
                    </li>
                  ))}
                </ul>
                <div className="space-y-4 border-t-[3px] border-black bg-[#171b26] px-5 py-5">
                  <label className="block">
                    <span className="sh mb-2 block font-px text-[16px] uppercase text-ink-300">Minecraft name</span>
                    <div className="flex items-center gap-3">
                      <img src={avatar(name.trim())} alt="" className="slot h-12 w-12 p-1" />
                      <input
                        value={name}
                        onChange={(e) => { setName(e.target.value.replace(/\s/g, "")); setError(""); }}
                        placeholder="Steve or .BedrockName"
                        maxLength={17}
                        autoComplete="off"
                        spellCheck={false}
                        className={`slot sh h-12 w-full px-3 text-[24px] text-ink-100 outline-none placeholder:text-ink-400 ${name && !valid ? "ring-2 ring-[#ff6a62]" : ""}`}
                      />
                    </div>
                    {name && !valid && <span className="sh mt-1.5 block text-[16px] text-[#ff8a7c]">2 to 16 letters, numbers or _. Bedrock names start with a dot.</span>}
                  </label>
                  <div className="flex items-baseline justify-between">
                    <span className="sh font-px text-[16px] uppercase text-ink-300">Total</span>
                    <span className="sh text-[32px] text-ink-100">{usd(total)}</span>
                  </div>
                  {error && <div className="slot sh p-3 text-[16px] text-[#ff8a7c]">{error}</div>}
                  {!enough ? (
                    <p className="slot sh p-3 text-center text-[16px] text-ink-300">The smallest order is {usd(MIN_ORDER_CENTS)}.</p>
                  ) : !valid ? (
                    <p className="slot sh p-3 text-center text-[16px] text-ink-300">Enter your Minecraft name to pay.</p>
                  ) : (
                    <Pay name={name.trim()} onDone={onDone} onError={onError} />
                  )}
                  <p className="sh text-center text-[16px] text-ink-400">
                    Delivered automatically in game. Help on <a className="text-au-light hover:underline" href={DISCORD} target="_blank" rel="noreferrer">Discord</a>.
                  </p>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
