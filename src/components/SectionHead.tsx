import type { ReactNode } from "react";

export default function SectionHead({ id, title, accent, sub }: { id: string; title: string; accent: string; sub?: ReactNode }) {
  return (
    <div id={id} className="mb-10 flex justify-center">
      <div className="panel max-w-3xl text-center">
        <h2 className="sh px-4 text-[32px] leading-none text-ink-100 md:text-[32px]">
          {title} <span className="text-au-light">{accent}</span>
        </h2>
        {sub && <p className="sh mt-2 px-4 font-px text-[16px] uppercase leading-relaxed text-ink-300">{sub}</p>}
      </div>
    </div>
  );
}
