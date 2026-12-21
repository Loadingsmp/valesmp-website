import { DISCORD } from "./Faq";
import { SERVER_ADDRESS } from "./CopyIp";

export default function Footer() {
  return (
    <footer className="relative mt-16 bg-navy-900">
      <div className="relative h-[calc(60px*var(--s))] overflow-hidden">
        <img src="/art/trees.png" alt="" className="absolute bottom-[calc(14px*var(--s))] left-[6%] w-[calc(120px*var(--s))]" />
        <img src="/art/trees.png" alt="" className="absolute bottom-[calc(14px*var(--s))] right-[6%] hidden w-[calc(120px*var(--s))] -scale-x-100 md:block" />
        <div
          className="absolute inset-x-0 bottom-0 h-[calc(22px*var(--s))]"
          style={{ backgroundImage: "url(/art/ground.png)", backgroundSize: "calc(160px * var(--s)) calc(22px * var(--s))", backgroundRepeat: "repeat-x", imageRendering: "pixelated" }}
        />
      </div>
      <div className="bg-[#171b26]">
        <div className="container flex flex-col items-center gap-5 py-10 text-center">
          <img src="/art/logo.png" alt="ValeSMP" className="w-[134px]" />
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[16px]">
            <a href="#ranks" className="sh text-ink-200 hover:text-au-light">Ranks</a>
            <a href="#spawners" className="sh text-ink-200 hover:text-au-light">Spawners</a>
            <a href="#keys" className="sh text-ink-200 hover:text-au-light">Keys</a>
            <a href="#help" className="sh text-ink-200 hover:text-au-light">Help</a>
            <a href={DISCORD} target="_blank" rel="noreferrer" className="sh text-ink-200 hover:text-au-light">Discord</a>
          </div>
          <p className="sh font-px text-[16px] uppercase text-ink-300">Play at {SERVER_ADDRESS}</p>
          <p className="max-w-xl text-[16px] leading-relaxed text-ink-400">
            © 2026 ValeSMP. Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft. Payments are processed by PayPal.
          </p>
        </div>
      </div>
    </footer>
  );
}
