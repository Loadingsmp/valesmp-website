import { calm, setCalm } from "@/lib/calm";
import { DISCORD, SERVER_ADDRESS } from "@/lib/links";

export default function Footer({ onBack }: { onBack: () => void }) {
  return (
    <footer className="wrap pb-10 pt-6">
      <div className="flex flex-col gap-8 border-t border-line pt-10 md:flex-row md:items-center md:justify-between">
        <img src="/art/logo.png" alt="ValeSMP" width={134} height={68} className="pixel" />
        <div className="flex flex-wrap gap-x-8 gap-y-3 text-[16px] font-semibold">
          <button onClick={onBack} className="hover:text-soft">Gamemodes</button>
          <button onClick={() => setCalm(!calm())} className="hover:text-soft">Animations: {calm() ? "off" : "on"}</button>
          <a href={DISCORD} target="_blank" rel="noreferrer" className="hover:text-soft">Discord</a>
          <span className="text-soft">{SERVER_ADDRESS}</span>
        </div>
      </div>
      <p className="mt-8 max-w-[90ch] text-[14px] leading-relaxed text-soft">© 2026 ValeSMP. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft. Payments are processed by PayPal.</p>
    </footer>
  );
}
