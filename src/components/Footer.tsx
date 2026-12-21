import { DISCORD } from "./Faq";
import { SERVER_ADDRESS } from "./CopyIp";

export default function Footer() {
  return (
    <footer className="mt-10 border-t border-white/5 bg-night-950/60">
      <div className="container flex flex-col items-center gap-6 py-12 text-center">
        <img src="/brand/logo.webp" alt="ValeSMP" className="h-14 w-auto opacity-90" />
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 font-display text-sm font-semibold text-frost-200">
          <a href="#ranks" className="hover:text-white">Ranks</a>
          <a href="#spawners" className="hover:text-white">Spawners</a>
          <a href="#keys" className="hover:text-white">Keys</a>
          <a href="#help" className="hover:text-white">Help</a>
          <a href={DISCORD} target="_blank" rel="noreferrer" className="hover:text-white">Discord</a>
        </div>
        <p className="font-pixel text-[12px] text-frost-400">Play at {SERVER_ADDRESS}</p>
        <p className="max-w-xl text-xs leading-relaxed text-frost-400/80">
          © 2026 ValeSMP. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
          Payments are processed by PayPal.
        </p>
      </div>
    </footer>
  );
}
