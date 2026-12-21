import { useEffect, useState } from "react";
import { CartProvider } from "@/lib/cart";
import { api, testKey, type StoreConfig } from "@/lib/api";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Ranks from "@/components/Ranks";
import Spawners from "@/components/Spawners";
import Keys from "@/components/Keys";
import Steps from "@/components/Steps";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";

function TestBanner() {
  const [sandbox, setSandbox] = useState(false);
  useEffect(() => {
    if (!testKey()) return;
    api<StoreConfig>("/api/config").then((c) => setSandbox(c.mode === "sandbox")).catch(() => setSandbox(false));
  }, []);
  if (!sandbox) return null;
  return (
    <div className="sh fixed bottom-4 left-1/2 z-[60] -translate-x-1/2 border-[3px] border-black bg-au-base px-4 py-2 font-px text-[16px] uppercase text-[#3a1a06]">
      PayPal sandbox test mode, no real money
    </div>
  );
}

export default function App() {
  return (
    <CartProvider>
      <Header />
      <main>
        <Hero />
        <Ranks />
        <Spawners />
        <Keys />
        <Steps />
        <Faq />
      </main>
      <Footer />
      <CartDrawer />
      <TestBanner />
    </CartProvider>
  );
}
