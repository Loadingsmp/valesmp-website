import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Loader2, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/lib/cart";
import { MIN_ORDER_CENTS, USERNAME, headUrl, shown, usd } from "@/lib/catalog";
import { api, type Capture, type StoreConfig } from "@/lib/api";
import { loadPayPal } from "@/lib/paypal";
import Stepper from "./Stepper";
import { DISCORD } from "./Faq";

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
        <div className="flex h-[110px] items-center justify-center gap-2 text-frost-400"><Loader2 className="animate-spin" size={18} /> Loading PayPal</div>
      )}
      {state === "off" && (
        <div className="rounded-lg border border-gold-500/30 bg-gold-500/10 p-4 text-sm text-gold-100">Checkout is being set up right now. Please come back in a little while.</div>
      )}
      {state === "busy" && (
        <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 rounded-lg bg-night-900/90 font-semibold"><Loader2 className="animate-spin" size={18} /> Finishing your payment</div>
      )}
      <div ref={box} className={state === "loading" || state === "off" ? "hidden" : "rounded-lg bg-white p-3"} />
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
        <motion.div className="fixed inset-0 z-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <motion.aside
            role="dialog"
            aria-label="Your cart"
            className="absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col border-l border-white/10 bg-night-900 shadow-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
          >
            <div className="flex items-center justify-between border-b border-white/5 px-6 py-5">
              <h2 className="flex items-center gap-2 text-xl font-extrabold"><ShoppingBag size={20} className="text-leaf-300" /> Your cart</h2>
              <button onClick={() => setOpen(false)} className="rounded-md p-1.5 text-frost-400 hover:bg-white/5 hover:text-white" aria-label="Close"><X size={20} /></button>
            </div>

            {done ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <img src="/brand/gift.png" alt="" className="pixel h-20 w-20 animate-bob" />
                <h3 className="mt-6 font-pixel text-3xl font-bold text-leaf-300">Thank you!</h3>
                {done.queued ? (
                  <p className="mt-3 text-frost-200">
                    {done.items?.join(", ")} {done.items && done.items.length > 1 ? "are" : "is"} on the way to <b className="text-white">{done.name}</b>. Join the server and it arrives within seconds.
                  </p>
                ) : (
                  <p className="mt-3 text-frost-200">{done.error}</p>
                )}
                <p className="mt-4 font-pixel text-[11px] text-frost-400">Order {done.order}</p>
                <button className="btn btn-leaf mt-8" onClick={() => { setDone(null); setOpen(false); }}>Back to the store</button>
              </div>
            ) : lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center text-frost-400">
                <ShoppingBag size={42} className="text-white/15" />
                <p className="mt-4">Your cart is empty.</p>
                <a href="#ranks" onClick={() => setOpen(false)} className="btn btn-ghost mt-6">Browse the store</a>
              </div>
            ) : (
              <>
                <ul className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
                  {lines.map(({ item, quantity }) => (
                    <li key={item.id} className="card flex items-center gap-3 p-3">
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-black/30">
                        {item.category === "spawners" && <img src={headUrl(item, 40)} alt="" className="h-9 w-9" />}
                        {item.category === "keys" && <img src={`/brand/keys/${(item.crate || "").replace("-crate", "")}.png`} alt="" className="pixel h-9 w-9" />}
                        {item.category === "ranks" && <span className="font-pixel text-lg font-bold" style={{ color: item.colour }}>{item.short[0]}</span>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display font-bold">{shown(item, quantity)}</p>
                        <p className="text-sm text-frost-400">{usd(item.cents * quantity)}</p>
                      </div>
                      {item.max > 1 && <Stepper value={quantity} max={item.max} onChange={(v) => set(item.id, v)} label={item.name} />}
                      <button onClick={() => remove(item.id)} className="rounded-md p-2 text-frost-400 hover:bg-white/5 hover:text-red-300" aria-label={`Remove ${item.name}`}><Trash2 size={16} /></button>
                    </li>
                  ))}
                </ul>
                <div className="space-y-4 border-t border-white/5 bg-night-950/60 px-6 py-5">
                  <label className="block">
                    <span className="mb-2 block font-display text-sm font-semibold text-frost-200">Minecraft name</span>
                    <div className="flex items-center gap-3">
                      <img src={avatar(name.trim())} alt="" className="h-11 w-11 rounded-md bg-black/30" />
                      <input
                        value={name}
                        onChange={(e) => { setName(e.target.value.replace(/\s/g, "")); setError(""); }}
                        placeholder="Steve or .BedrockName"
                        maxLength={17}
                        autoComplete="off"
                        spellCheck={false}
                        className={`h-11 w-full rounded-lg border bg-black/30 px-3 font-display font-semibold outline-none transition-colors ${name && !valid ? "border-red-400/60" : "border-white/10 focus:border-leaf-300/60"}`}
                      />
                    </div>
                    {name && !valid && <span className="mt-1.5 block text-xs text-red-300">2 to 16 letters, numbers or _. Bedrock names start with a dot.</span>}
                  </label>
                  <div className="flex items-center justify-between">
                    <span className="text-frost-400">Total</span>
                    <span className="font-display text-3xl font-black">{usd(total)}</span>
                  </div>
                  {error && (
                    <div className="flex gap-2 rounded-lg border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200"><AlertTriangle size={16} className="mt-0.5 shrink-0" /> {error}</div>
                  )}
                  {!enough ? (
                    <p className="rounded-lg bg-white/5 p-3 text-center text-sm text-frost-400">The smallest order is {usd(MIN_ORDER_CENTS)}.</p>
                  ) : !valid ? (
                    <p className="rounded-lg bg-white/5 p-3 text-center text-sm text-frost-400">Enter your Minecraft name to pay.</p>
                  ) : (
                    <Pay name={name.trim()} onDone={onDone} onError={onError} />
                  )}
                  <p className="flex items-center justify-center gap-1.5 text-center text-xs text-frost-400">
                    <CheckCircle2 size={13} className="text-leaf-300" /> Delivered automatically in game. Help on <a className="underline hover:text-white" href={DISCORD} target="_blank" rel="noreferrer">Discord</a>.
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
