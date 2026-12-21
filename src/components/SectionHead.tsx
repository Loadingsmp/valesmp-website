import type { ReactNode } from "react";

export default function SectionHead({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div id={id} className="mb-10 flex flex-col items-center text-center">
      <span className="eyebrow">{eyebrow}</span>
      <h2 className="mt-3 text-3xl font-extrabold sm:text-[2.6rem]">{title}</h2>
      {children && <div className="mt-4 max-w-2xl text-frost-400">{children}</div>}
    </div>
  );
}
