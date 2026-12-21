import Snow from "./Snow";
import CopyIp from "./CopyIp";

export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden bg-navy-900 pt-[76px]">
      <div className="rays pointer-events-none absolute left-1/2 top-[40%] h-[2400px] w-[2400px] -translate-x-1/2 -translate-y-1/2 animate-rays opacity-80" />
      <Snow />
      <div className="container relative flex flex-col items-center pb-[calc(58px*var(--s))] pt-10 text-center md:pt-14">
        <img
          src="/art/esc_top.png"
          alt="ValeSMP"
          className="w-[216px] sm:w-[432px] lg:w-[864px]"
        />
        <p className="sh mt-8 font-px text-[16px] uppercase text-ink-300">The official ValeSMP store</p>
        <h1 className="sh mt-3 text-[32px] leading-none text-ink-100 md:text-[48px]">
          Ranks, spawners and <span className="text-au-light">keys</span>
        </h1>
        <p className="sh mt-3 max-w-xl text-[24px] text-ink-300">Pay once and it lands in your game within seconds. Offline? It waits for your next join.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <a href="#ranks" className="mc-btn gold min-w-[calc(80px*var(--s))]">Open the store</a>
          <CopyIp />
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0">
        <img src="/art/creeper.png" alt="" className="absolute bottom-[calc(16px*var(--s))] left-[3%] hidden w-[calc(66px*var(--s))] animate-bob xl:block" />
        <img src="/art/fox.png" alt="" className="absolute bottom-[calc(16px*var(--s))] right-[3%] hidden w-[calc(66px*var(--s))] animate-bob xl:block" style={{ animationDelay: "1.5s" }} />
        <div
          className="h-[calc(22px*var(--s))] w-full"
          style={{ backgroundImage: "url(/art/ground.png)", backgroundSize: "calc(160px * var(--s)) calc(22px * var(--s))", backgroundRepeat: "repeat-x", imageRendering: "pixelated" }}
        />
      </div>
    </section>
  );
}
