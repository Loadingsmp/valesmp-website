import { startTransition, useCallback, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CartProvider } from "@/lib/cart";
import { ShopProvider, useShop } from "@/lib/shop";
import Login from "@/components/Login";
import Prefs from "@/components/Prefs";
import { calm } from "@/lib/calm";
import { api, testKey, type StoreConfig } from "@/lib/api";
import { SPAWNERS } from "@/lib/catalog";
import { warm } from "@/lib/three";
import Loader from "@/components/Loader";
import Picker from "@/components/Picker";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Ranks from "@/components/Ranks";
import Keys from "@/components/Keys";
import Spawners from "@/components/Spawners";
import Delivery from "@/components/Delivery";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";

type Page = "pick" | "survival";
type Wipe = { top: number; right: number; bottom: number; left: number };

const page = (): Page => (location.pathname.replace(/\/$/, "") === "/survival" ? "survival" : "pick");

function TestBanner() {
  const [sandbox, setSandbox] = useState(false);
  useEffect(() => {
    if (!testKey()) return;
    api<StoreConfig>("/api/config").then((c) => setSandbox(c.mode === "sandbox")).catch(() => setSandbox(false));
  }, []);
  if (!sandbox) return null;
  return <div className="fixed bottom-4 left-1/2 z-[60] -translate-x-1/2 whitespace-nowrap rounded-full bg-[#ffc928] px-5 py-2.5 text-[14px] font-semibold text-black">PayPal sandbox test, no real money</div>;
}

function Sheets() {
  const { sheet } = useShop();
  return (
    <AnimatePresence>
      {sheet === "login" && <Login key="login" />}
      {sheet === "prefs" && <Prefs key="prefs" />}
    </AnimatePresence>
  );
}

export default function App() {
  const [at, setAt] = useState<Page>(page);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [below, setBelow] = useState(false);
  const [wipe, setWipe] = useState<Wipe | null>(null);

  const go = useCallback((to: Page) => {
    history.pushState(null, "", to === "survival" ? "/survival" : "/");
    setAt(to);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  useEffect(() => {
    const back = () => setAt(page());
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  useEffect(() => {
    document.title = at === "survival" ? "Survival shop | ValeSMP Store" : "ValeSMP Store";
  }, [at]);

  useEffect(() => {
    if (loading) return;
    const later = setTimeout(() => {
      if (at === "pick") return void warm([["hero", "hero"]]).catch(() => undefined);
      warm([["rank", "premium"], ["rank", "ultimate"], ["rank", "eternal"], ["rank", "vale"], ["show", "common"], ["stage", SPAWNERS.find((x) => x.mob === "panda")!.head], ["arrive", "arrive"]]).catch(() => undefined);
    }, 700);
    return () => clearTimeout(later);
  }, [loading, at]);

  const finish = useCallback(() => {
    setLoading(false);
    startTransition(() => setBelow(true));
  }, []);

  const open = (r: DOMRect) => setWipe({ top: r.top, right: innerWidth - r.right, bottom: innerHeight - r.bottom, left: r.left });

  return (
    <MotionConfig reducedMotion={calm() ? "always" : "never"}>
      <ShopProvider>
      <CartProvider>
        {at === "pick" ? (
          <Picker ready={ready} onOpen={open} />
        ) : ready ? (
          <>
            <Header onBack={() => go("pick")} />
            <main>
              <Hero />
              {below && (
                <>
                  <Ranks />
                  <Keys />
                  <Spawners />
                  <Delivery />
                  <Faq />
                </>
              )}
            </main>
            {below && <Footer onBack={() => go("pick")} />}
          </>
        ) : null}
        <CartDrawer />
        <Sheets />
        <TestBanner />
        <AnimatePresence>
          {wipe && (
            <motion.div
              key="wipe"
              className="fixed inset-0 z-[90] bg-[#1f6fff]"
              initial={{ clipPath: `inset(${wipe.top}px ${wipe.right}px ${wipe.bottom}px ${wipe.left}px round 36px)`, opacity: 0 }}
              animate={{ clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1 }}
              exit={{ clipPath: "inset(0px 0px 100% 0px round 0px)" }}
              transition={{ duration: 0.6, ease: [0.7, 0, 0.2, 1], opacity: { duration: 0.12 } }}
              onAnimationComplete={(d) => {
                if (typeof d === "object" && (d as { opacity?: number }).opacity === 1 && at === "pick") {
                  setBelow(false);
                  go("survival");
                  requestAnimationFrame(() => requestAnimationFrame(() => setWipe(null)));
                  setTimeout(() => startTransition(() => setBelow(true)), 750);
                }
              }}
            />
          )}
        </AnimatePresence>
        {loading && <Loader shop={at === "survival"} onReveal={() => setReady(true)} onDone={finish} />}
      </CartProvider>
      </ShopProvider>
    </MotionConfig>
  );
}
