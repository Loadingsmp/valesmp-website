import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Trash2, X } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useShop, type Word } from "@/lib/shop";
import { MIN_ORDER_CENTS, type Item } from "@/lib/catalog";
import { api, type Basket, type Capture } from "@/lib/api";
import { loadPayPal } from "@/lib/paypal";
import { loadTebex, openTebex, small } from "@/lib/tebex";
import { DISCORD } from "@/lib/links";
import { EASE, Roll } from "./Motion";
import Object3D from "./Object3D";
import Stepper from "./Stepper";
import { keyArt } from "./Keys";
import RankWord, { rankOf } from "./RankWord";
import Face from "./Face";

function Thumb({ item }: { item: Item }) {
  if (item.category === "ranks") {
    return (
      <span className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-[18px]" style={{ background: item.dark }}>
        <RankWord rank={rankOf(item.id)} scale={1} />
      </span>
    );
  }
  return (
    <span className="h-[72px] w-[72px] shrink-0 rounded-[18px] bg-[#2b2b31]">
      <Object3D kind={item.category === "keys" ? "key" : "spawner"} id={item.category === "keys" ? keyArt(item) : item.head} className="h-full w-full" />
    </span>
  );
}

type Failure = Error & { data?: { code?: Word; retry?: boolean; stale?: boolean } };
type Done = { name: string; items: string[] };

const KEPT = "valesmp-order";

function returned(): Done | null {
  if (new URLSearchParams(location.search).get("paid") !== "1") return null;
  history.replaceState(null, "", location.pathname);
  try {
    const d = JSON.parse(sessionStorage.getItem(KEPT) || "null");
    sessionStorage.removeItem(KEPT);
    return d && typeof d.name === "string" && Array.isArray(d.items) ? d : null;
  } catch {
    return null;
  }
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

type PayProps = { name: string; items: string[]; onDone: (d: Done) => void; onError: (m: string) => void };

async function insist(id: string) {
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, Math.min(30000, 4000 * (i + 1))));
    const c = await api<Capture>("/api/capture", { id, again: true }).catch(() => null);
    if (c?.queued) return;
  }
}

function PayPal({ name, items, onDone, onError }: PayProps) {
  const { lines } = useCart();
  const { t, currency, minor, reload } = useShop();
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "off" | "busy">("loading");
  const sum = lines.reduce((s, l) => s + minor(l.item, l.quantity), 0);
  const latest = useRef({ name, lines, sum, t, items });
  latest.current = { name, lines, sum, t, items };
  const say = (e: unknown) => onError(latest.current.t((e as Failure).data?.code || "eGeneric"));

  useEffect(() => {
    let alive = true;
    let buttons: { close?: () => Promise<void> } | null = null;
    (async () => {
      try {
        const cfg = await reload();
        if (!cfg.clientId) {
          if (alive) setState("off");
          return;
        }
        const paypal = await loadPayPal(cfg.clientId, currency);
        if (!alive || !box.current) return;
        const b = paypal.Buttons({
          style: { layout: "vertical", color: "gold", shape: "pill", label: "pay", height: 50 },
          createOrder: async () => {
            const { name: n, lines: l, sum: seen } = latest.current;
            try {
              const res = await api<{ id: string }>("/api/checkout", { pay: "paypal", name: n, currency, total: seen, lines: l.map((x) => ({ id: x.item.id, quantity: x.quantity })) });
              return res.id;
            } catch (e) {
              if ((e as Failure).data?.stale) await reload().catch(() => undefined);
              throw e;
            }
          },
          onApprove: async (data: { orderID: string }, actions: { restart?: () => void }) => {
            setState("busy");
            try {
              const c = await api<Capture>("/api/capture", { id: data.orderID });
              if (!c.queued) insist(data.orderID);
              onDone({ name: c.name || latest.current.name, items: c.items || latest.current.items });
            } catch (e) {
              setState("ready");
              say(e);
              if ((e as Failure).data?.retry) actions?.restart?.();
            }
          },
          onError: say,
        });
        buttons = b;
        box.current.innerHTML = "";
        await b.render(box.current);
        if (alive) setState("ready");
      } catch (e) {
        if (alive) {
          setState("off");
          say(e);
        }
      }
    })();
    return () => {
      alive = false;
      buttons?.close?.().catch(() => undefined);
    };
  }, [onDone, onError, currency]);

  return (
    <div className="relative">
      {state === "loading" && <div className="h-[50px] animate-pulse rounded-full bg-lift" aria-hidden />}
      {state === "off" && <div className="rounded-[20px] bg-lift p-4 text-[15px] leading-snug">{t("off")}</div>}
      {state === "busy" && <div className="absolute inset-0 z-10 flex items-center justify-center rounded-[20px] bg-card font-semibold">{t("busy")}</div>}
      <div ref={box} className={state === "loading" || state === "off" ? "hidden" : "rounded-[28px] bg-white p-3"} />
    </div>
  );
}

function TebexPay({ name, items, onDone, onError }: PayProps) {
  const { lines } = useCart();
  const { t, lang, show, minor, reload } = useShop();
  const [state, setState] = useState<"loading" | "ready" | "off" | "busy">("loading");

  useEffect(() => {
    let alive = true;
    reload().then((c) => alive && setState(c.pay ? "ready" : "off")).catch(() => alive && setState("ready"));
    if (!small()) loadTebex().catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [reload]);

  const pay = async () => {
    if (state !== "ready") return;
    setState("busy");
    onError("");
    const done = { name, items };
    const away = small();
    try {
      const b = await api<Basket>("/api/checkout", { pay: "tebex", name, away, lines: lines.map((l) => ({ id: l.item.id, quantity: l.quantity })) });
      const leave = () => {
        sessionStorage.setItem(KEPT, JSON.stringify(done));
        location.assign(b.url);
      };
      if (away) return leave();
      try {
        await openTebex(b.ident, lang, { paid: () => onDone(done), closed: () => setState("ready") });
      } catch {
        leave();
      }
    } catch (e) {
      setState("ready");
      onError(t((e as Failure).data?.code || "eGeneric"));
    }
  };

  if (state === "loading") return <div className="h-14 animate-pulse rounded-full bg-lift" aria-hidden />;
  if (state === "off") return <div className="rounded-[20px] bg-lift p-4 text-[15px] leading-snug">{t("off")}</div>;
  return (
    <div>
      <button className="pill pill-white h-14 w-full disabled:opacity-60" disabled={state === "busy"} onClick={pay}>
        {state === "busy" ? t("busy") : t("payNow", { price: show(lines.reduce((s, l) => s + minor(l.item, l.quantity), 0)) })}
      </button>
      <p className="mt-3 text-center text-[14px] leading-snug text-soft">{t("payNote")}</p>
    </div>
  );
}

function TestPay({ name, items, onDone, onError }: PayProps) {
  const { lines } = useCart();
  const { t, currency, reload } = useShop();
  const [who, setWho] = useState(name);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    reload().then((c) => c.tester && setWho(c.tester)).catch(() => undefined);
  }, [reload]);

  const give = async () => {
    setBusy(true);
    onError("");
    try {
      const c = await api<Capture>("/api/checkout", { pay: "test", name: who, currency, lines: lines.map((l) => ({ id: l.item.id, quantity: l.quantity })) });
      onDone({ name: c.name || who, items: c.items || items });
    } catch (e) {
      onError(t((e as Failure).data?.code || "eGeneric"));
      setBusy(false);
    }
  };

  return (
    <div>
      <button className="pill h-14 w-full bg-[#ffc928] text-black disabled:opacity-60" disabled={busy} onClick={give}>{busy ? t("busy") : "Test purchase, free"}</button>
      <p className="mt-3 text-center text-[14px] leading-snug text-soft">{`Nothing is paid. The items go to ${who}.`}</p>
    </div>
  );
}

function Pay(props: PayProps) {
  const { pay } = useShop();
  if (pay === "test") return <TestPay {...props} />;
  return pay === "tebex" ? <TebexPay {...props} /> : <PayPal {...props} />;
}

export default function CartDrawer() {
  const { lines, total, set, remove, open, setOpen, clear } = useCart();
  const { t, price, show, minor, mob, player, skin, sheet, setSheet } = useShop();
  const title = (item: Item, q: number) => {
    const base = item.category === "keys" ? t("key", { name: item.short }) : item.category === "spawners" ? `${mob(item).name} Spawner` : item.name;
    return q * item.unit === 1 ? base : `${q * item.unit}x ${base}`;
  };
  const [error, setError] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const enough = total >= MIN_ORDER_CENTS;
  const onError = useMemo(() => (m: string) => setError(m), []);
  const onDone = useMemo(() => (d: Done) => { setError(""); setDone(d); clear(); }, [clear]);

  useEffect(() => {
    const back = returned();
    if (!back) return;
    setDone(back);
    clear();
    setOpen(true);
  }, [clear, setOpen]);

  useEffect(() => {
    if (!open || sheet) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [open, sheet, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="absolute inset-0 bg-black/65" onClick={() => setOpen(false)} />
          <motion.aside
            role="dialog"
            aria-modal
            aria-label={t("yourCart")}
            className="absolute inset-x-0 bottom-0 top-10 flex flex-col overflow-hidden rounded-t-[32px] bg-card md:inset-y-4 md:left-auto md:right-4 md:w-[480px] md:rounded-[36px]"
            initial={{ x: innerWidth < 768 ? 0 : "105%", y: innerWidth < 768 ? "100%" : 0 }}
            animate={{ x: 0, y: 0 }}
            exit={{ x: innerWidth < 768 ? 0 : "105%", y: innerWidth < 768 ? "100%" : 0 }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <div className="flex items-center justify-between px-6 pb-3 pt-6 md:px-8 md:pt-8">
              <h2 className="text-[32px] font-extrabold tracking-[-0.045em]">{done ? "" : t("yourCart")}</h2>
              <button onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full bg-lift transition duration-300 hover:rotate-90 hover:bg-[#2d2d34]" aria-label={t("close")}><X size={20} strokeWidth={2.6} /></button>
            </div>

            {done ? (
              <div className="relative flex flex-1 flex-col items-center justify-center px-8 pb-10 text-center">
                <Confetti />
                <Object3D kind="arrive" state={skin} follow className="h-[300px] w-full" />
                <h3 className="mt-4 text-[52px] font-extrabold leading-none tracking-[-0.05em]">{t("thanks")}</h3>
                {done.items.length > 0 && <p className="mt-5 max-w-[32ch] text-[19px] font-semibold leading-snug">{done.items.join(", ")}</p>}
                <p className="mt-4 max-w-[32ch] text-[18px] leading-snug text-soft">{t("onWay", { name: done.name })}</p>
                <button className="pill pill-white mt-9 h-14 px-9" onClick={() => { setDone(null); setOpen(false); }}>{t("back")}</button>
              </div>
            ) : lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 pb-16 text-center">
                <Object3D kind="key" id="common" className="h-52 w-52" />
                <p className="mt-5 text-[22px] font-semibold tracking-[-0.02em]">{t("empty")}</p>
                <button onClick={() => setOpen(false)} className="pill pill-white mt-7">{t("keep")}</button>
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
                            <p className="text-[17px] font-semibold leading-tight tracking-[-0.015em]">{title(item, quantity)}</p>
                            <p className="mt-1 text-[15px] text-soft">{item.before && <s className="mr-1.5 opacity-70">{price(item.before, quantity)}</s>}{price(item, quantity)}{item.days ? ` ${t("days", { n: item.days })}` : ""}</p>
                            {item.max > 1 && <div className="mt-2 flex"><Stepper value={quantity} max={item.max} onChange={(v) => set(item.id, v)} label={item.name} /></div>}
                          </div>
                          <button onClick={() => remove(item.id)} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-soft transition hover:bg-lift hover:text-white" aria-label={`${t("remove")} ${item.name}`}><Trash2 size={18} strokeWidth={2.2} /></button>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="space-y-5 px-6 pb-7 pt-4 md:px-8">
                  {player && (
                    <div className="flex items-center gap-4 rounded-[22px] bg-lift p-3 pr-4">
                      <Face head={player.head} size={48} className="rounded-[12px]" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] text-soft">{t("itemsFor")}</span>
                        <span className="block truncate text-[18px] font-semibold">{player.name}</span>
                      </span>
                      <button className="text-[15px] font-semibold underline underline-offset-4" onClick={() => setSheet("login")}>{t("change")}</button>
                    </div>
                  )}
                  <div className="flex items-end justify-between border-t border-line pt-5">
                    <span className="pb-1.5 text-[18px] font-medium text-soft">{t("total")}</span>
                    <Roll value={show(lines.reduce((s, l) => s + minor(l.item, l.quantity), 0))} className="text-[44px] font-extrabold leading-[1.1] tracking-[-0.05em]" />
                  </div>
                  {error && <div role="alert" className="rounded-[20px] bg-[#3a1a1c] p-4 text-[15px] leading-snug text-[#ffb3b5]">{error}</div>}
                  {!enough ? (
                    <p className="flex h-14 items-center justify-center rounded-full bg-lift text-[16px] font-semibold text-soft">{t("min", { price: price({ cents: MIN_ORDER_CENTS }) })}</p>
                  ) : !player ? (
                    <button className="pill pill-white h-14 w-full" onClick={() => setSheet("login")}>{t("loginPay")}</button>
                  ) : (
                    <Pay name={player.name} items={lines.map((l) => title(l.item, l.quantity))} onDone={onDone} onError={onError} />
                  )}
                  <p className="text-center text-[14px] text-soft"><a className="underline underline-offset-4 hover:text-white" href={DISCORD} target="_blank" rel="noreferrer">{t("discord")}</a></p>
                </div>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
