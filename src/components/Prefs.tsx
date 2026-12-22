import { Check } from "lucide-react";
import { CURRENCIES, LANGUAGES, useShop } from "@/lib/shop";
import Sheet from "./Sheet";

export function currencyName(code: string, lang: string) {
  const n = new Intl.DisplayNames(lang, { type: "currency" }).of(code) || code;
  return n[0].toLocaleUpperCase(lang) + n.slice(1);
}

export default function Prefs() {
  const { t, lang, setLang, currency, setCurrency, ready, setSheet } = useShop();
  const row = (on: boolean) => `flex h-[42px] w-full items-center justify-between gap-3 rounded-[14px] px-4 text-left text-[16px] font-semibold transition-colors ${on ? "bg-white text-black" : "hover:bg-lift"}`;
  return (
    <Sheet title={t("prefs")} wide onClose={() => setSheet("")}>
      <div className="p-5 md:p-10">
        <h2 className="px-1 pr-14 text-[32px] font-extrabold leading-[1.05] tracking-[-0.045em] md:text-[44px]">{t("prefs")}</h2>
        <div className="mt-7 grid gap-8 md:grid-cols-2 md:gap-10">
          <section>
            <h3 className="mb-3 px-1 text-[15px] font-medium text-soft">{t("language")}</h3>
            <div className="grid grid-cols-2 gap-1">
              {LANGUAGES.map(([id, name]) => (
                <button key={id} lang={id} aria-pressed={lang === id} className={row(lang === id)} onClick={() => setLang(id)}>
                  <span className="truncate">{name}</span>
                  {lang === id && <Check size={17} strokeWidth={3} className="shrink-0" />}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h3 className="mb-3 px-1 text-[15px] font-medium text-soft">{t("currency")}</h3>
            <div className="grid gap-1">
              {CURRENCIES.filter(ready).map((c) => (
                <button key={c} aria-pressed={currency === c} className={row(currency === c)} onClick={() => setCurrency(c)}>
                  <span className="truncate">{currencyName(c, lang)}</span>
                  <span className={currency === c ? "" : "text-soft"}>{c}</span>
                </button>
              ))}
            </div>
            <p className="mt-4 px-1 text-[14px] leading-snug text-soft">{t("rate")}</p>
          </section>
        </div>
      </div>
    </Sheet>
  );
}
