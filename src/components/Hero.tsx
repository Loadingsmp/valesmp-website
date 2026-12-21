import { ShieldCheck, Sparkles, Zap } from "lucide-react";
import Snow from "./Snow";
import Skyline from "./Skyline";
import CopyIp from "./CopyIp";

const TRUST = [
  { icon: Zap, title: "Instant delivery", text: "Straight into the game, even when you are offline" },
  { icon: Sparkles, title: "Java and Bedrock", text: "One store for every player on ValeSMP" },
  { icon: ShieldCheck, title: "Secure checkout", text: "Paid through PayPal, cards accepted" },
];

export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pb-40 pt-32 sm:pt-36">
      <Snow />
      <div className="container relative flex flex-col items-center text-center">
        <span className="chip animate-rise">
          <img src="/brand/gift.png" alt="" className="pixel h-4 w-4" />
          Official ValeSMP store
        </span>
        <img
          src="/brand/logo.webp"
          alt="ValeSMP"
          className="mt-8 w-[min(560px,86vw)] animate-bob drop-shadow-[0_24px_50px_rgba(43,224,28,0.28)]"
          style={{ animationDelay: "0.2s" }}
        />
        <h1 className="mt-10 max-w-3xl animate-rise text-4xl font-black leading-[1.05] sm:text-6xl" style={{ animationDelay: "0.1s" }}>
          Gear up for <span className="text-shine animate-shine">survival</span>
        </h1>
        <p className="mt-5 max-w-xl animate-rise text-lg text-frost-200" style={{ animationDelay: "0.18s" }}>
          Ranks, spawners and crate keys for ValeSMP, handed to you in game the moment your payment goes through.
        </p>
        <div className="mt-9 flex animate-rise flex-wrap items-center justify-center gap-3" style={{ animationDelay: "0.26s" }}>
          <a href="#ranks" className="btn btn-leaf px-6 text-lg">Browse the store</a>
          <CopyIp />
        </div>
        <div className="mt-16 grid w-full max-w-4xl animate-rise gap-3 sm:grid-cols-3" style={{ animationDelay: "0.34s" }}>
          {TRUST.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card flex items-start gap-3 p-4 text-left">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-leaf-500/10 text-leaf-300 ring-1 ring-leaf-300/20">
                <Icon size={20} />
              </span>
              <span>
                <span className="block font-display text-[15px] font-bold">{title}</span>
                <span className="block text-sm text-frost-400">{text}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
      <Skyline />
    </section>
  );
}
