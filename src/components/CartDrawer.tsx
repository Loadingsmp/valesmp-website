import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Trash2, X } from "lucide-react";
import { useCart } from "@/lib/cart";
import { MIN_ORDER_CENTS, USERNAME, shown, usd, type Item } from "@/lib/catalog";
import { api, type Capture, type StoreConfig } from "@/lib/api";
import { loadPayPal } from "@/lib/paypal";
import { DISCORD } from "@/lib/links";
import { EASE, Roll } from "./Motion";
import NameField from "./NameField";
import Object3D from "./Object3D";
import Stepper from "./Stepper";
import { keyArt } from "./Keys";
import { GEM } from "./RankCard";

function Thumb({ item }: { item: Item }) {
  if (item.category === "ranks") {
    return (
      <span className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-[18px]" style={{ background: item.dark }}>
        <img src={`/art/rank_${GEM[item.id]}.png`} alt="" className="pixel w-12" />
      </span>
    );
  }
  return (
    <span className="h-[72px] w-[72px] shrink-0 rounded-[18px] bg-[#2b2b31]">
      <Object3D kind={item.category === "keys" ? "key" : "spawner"} id={item.category === "keys" ? keyArt(item) : item.head} className="h-full w-full" />
    </span>
  );
}

function Confetti() {
  const bits = useMemo(() => Array.from({ length: 44 }, (_, i) => ({
    x: Math.cos(i * 2.4) * (90 + ((i * 53) % 190)),
    y: -90 - ((i * 71) % 260),
    s: 6 + (i % 3) * 4,
    c: ["#35d32f", "#ffc928", "#3f97ff", "#ff4552", "#ffffff"][i % 5],
  })), []);
  return (
    <span className="pointer-events-none absolute left-1/2 top-[42%]" aria-hidden>
      {bits.map((b, i) => (
        <motion.span key={i} className="absolute" style={{ width: b.s, height: b.s, background: b.c }} initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: b.x, y: [0, b.y, b.y + 520], opacity: [1, 1, 0], rotate: b.x * 2 }} transition={{ duration: 2.1, ease: "easeOut", times: [0, 0.35, 1] }} />
      ))}
    </span>
  );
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
          style: { layout: "vertical", color: "gold", shape: "pill", label: "pay", height: 50 },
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
      {state === "loading" && <div className="h-[50px] animate-pulse rounded-full bg-lift" aria-label="Loading PayPal" />}
      {state === "off" && <div className="rounded-[20px] bg-lift p-4 text-[15px] leading-snug">Checkout is being set up right now. Please come back in a little while.</div>}
      {state === "busy" && <div className="absolute inset-0 z-10 flex items-center justify-center rounded-[20px] bg-card font-semibold">Finishing your payment</div>}
      <div ref={box} className={state === "loading" || state === "off" ? "hidden" : "rounded-[28px] bg-white p-3"} />
    </div>
  );
}

export default function CartDrawer() {
  const { lines, total, set, remove, open, setOpen, name, clear } = useCart();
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
        <motion.div className="fixed inset-0 z-50 overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="absolute inset-0 bg-black/65" onClick={() => setOpen(false)} />
          <motion.aside
            role="dialog"
            aria-modal
            aria-label="Your cart"
            className="absolute inset-x-0 bottom-0 top-10 flex flex-col overflow-hidden rounded-t-[32px] bg-card md:inset-y-4 md:left-auto md:right-4 md:w-[480px] md:rounded-[36px]"
            initial={{ x: innerWidth < 768 ? 0 : "105%", y: innerWidth < 768 ? "100%" : 0 }}
            animate={{ x: 0, y: 0 }}
            exit={{ x: innerWidth < 768 ? 0 : "105%", y: innerWidth < 768 ? "100%" : 0 }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <div className="flex items-center justify-between px-6 pb-3 pt-6 md:px-8 md:pt-8">
              <h2 className="text-[32px] font-extrabold tracking-[-0.045em]">{done ? "" : "Your cart"}</h2>
              <button onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full bg-lift transition duration-300 hover:rotate-90 hover:bg-[#2d2d34]" aria-label="Close"><X size={20} strokeWidth={2.6} /></button>
            </div>

            {done ? (
              <div className="relative flex flex-1 flex-col items-center justify-center px-8 pb-10 text-center">
                <Confetti />
                <motion.img src="/brand/gift.png" alt="" className="pixel w-32" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 11 }} />
                <h3 className="mt-7 text-[52px] font-extrabold leading-none tracking-[-0.05em]">Thank you</h3>
                {done.queued ? (
                  <p className="mt-5 max-w-[32ch] text-[18px] leading-snug text-soft">
                    <span className="text-white">{done.items?.join(", ")}</span> {done.items && done.items.length > 1 ? "are" : "is"} on the way to <span className="text-white">{done.name}</span>. Join the server to get it.
                  </p>
                ) : (
                  <p className="mt-5 max-w-[32ch] text-[18px] leading-snug text-soft">{done.error}</p>
                )}
                <p className="mt-5 text-[14px] text-soft">Order {done.order}</p>
                <button className="pill pill-white mt-9 h-14 px-9" onClick={() => { setDone(null); setOpen(false); }}>Back to the shop</button>
              </div>
            ) : lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 pb-16 text-center">
                <Object3D kind="key" id="common" className="h-52 w-52" />
                <p className="mt-5 text-[22px] font-semibold tracking-[-0.02em]">Nothing in here yet</p>
                <button onClick={() => setOpen(false)} className="pill pill-white mt-7">Keep shopping</button>
              </div>
            ) : (
              <div className="flex flex-1 flex-col overflow-y-auto overscroll-contain">
                <ul className="flex-1 px-6 md:px-8">
                  <AnimatePresence initial={false}>
                    {lines.map(({ item, quantity }) => (
                      <motion.li key={item.id} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
                        <div className="flex items-center gap-4 py-3">
                          <Thumb item={item} />
                          <div className="min-w-0 flex-1">
                            <p className="text-[17px] font-semibold leading-tight tracking-[-0.015em]">{shown(item, quantity)}</p>
                            <p className="mt-1 text-[15px] text-soft">{usd(item.cents * quantity)}{item.days ? `, ${item.days} days` : ""}</p>
                            {item.max > 1 && <div className="mt-2 flex"><Stepper value={quantity} max={item.max} onChange={(v) => set(item.id, v)} label={item.name} /></div>}
                          </div>
                          <button onClick={() => remove(item.id)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-soft transition hover:bg-lift hover:text-white" aria-label={`Remove ${item.name}`}><Trash2 size={18} strokeWidth={2.2} /></button>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="space-y-5 px-6 pb-7 pt-4 md:px-8">
                  <NameField id="cart-name" onEdit={() => setError("")} />
                  <div className="flex items-end justify-between border-t border-line pt-5">
                    <span className="pb-1.5 text-[18px] font-medium text-soft">Total</span>
                    <Roll value={usd(total)} className="text-[44px] font-extrabold leading-[1.1] tracking-[-0.05em]" />
                  </div>
                  {error && <div role="alert" className="rounded-[20px] bg-[#3a1a1c] p-4 text-[15px] leading-snug text-[#ffb3b5]">{error}</div>}
                  {!enough ? (
                    <p className="flex h-14 items-center justify-center rounded-full bg-lift text-[16px] font-semibold text-soft">The smallest order is {usd(MIN_ORDER_CENTS)}</p>
                  ) : !valid ? (
                    <button className="pill pill-white h-14 w-full" onClick={() => document.getElementById("cart-name")?.focus()}>Enter your name to pay</button>
                  ) : (
                    <Pay name={name.trim()} onDone={onDone} onError={onError} />
                  )}
                  <p className="text-center text-[14px] text-soft">Need help? <a className="text-white underline underline-offset-4" href={DISCORD} target="_blank" rel="noreferrer">Ask on Discord</a></p>
                </div>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
