import { useShop, type Word } from "@/lib/shop";
import { Rise, Words } from "./Motion";
import Object3D from "./Object3D";
import { PixelText } from "./RankWord";

const STEPS: [Word, Word][] = [["s1", "s1d"], ["s2", "s2d"], ["s3", "s3d"]];

export default function Delivery() {
  const { t, player, skin, setSheet } = useShop();
  return (
    <section className="wrap py-16 md:py-28">
      <div className="grid gap-4 md:gap-5 lg:grid-cols-[1fr_1.25fr]">
        <Rise className="flex flex-col rounded-[32px] bg-white p-7 text-black md:rounded-[44px] md:p-11">
          <h2 className="text-[40px] font-extrabold leading-[1.02] tracking-[-0.045em] md:text-[56px]"><Words text={t("pay")} /></h2>
          <ol className="mt-10 flex flex-1 flex-col justify-end gap-6">
            {STEPS.map(([a, b]) => (
              <li key={a} className="border-t-2 border-black pt-4">
                <span className="block text-[20px] font-extrabold tracking-[-0.025em]">{t(a)}</span>
                <span className="mt-1 block text-[16px] leading-snug text-[#5b5b64]">{t(b)}</span>
              </li>
            ))}
          </ol>
        </Rise>
        <Rise delay={0.1} className="h-full">
          <div className="relative h-[460px] overflow-hidden rounded-[32px] bg-[#1f6fff] md:rounded-[44px] lg:h-full lg:min-h-[640px]">
            <Object3D kind="arrive" state={skin} follow className="absolute inset-0 h-full w-full" />
            {player ? (
              <span className="absolute inset-x-0 bottom-6 flex justify-center md:bottom-8"><PixelText text={player.name} scale={3} /></span>
            ) : (
              <button className="pill pill-white absolute bottom-6 left-1/2 h-14 -translate-x-1/2 px-8 md:bottom-8" onClick={() => setSheet("login")}>{t("login")}</button>
            )}
          </div>
        </Rise>
      </div>
    </section>
  );
}
