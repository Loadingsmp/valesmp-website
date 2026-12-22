import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import * as M from "@shared/currency.js";
import en from "@/lang/en.json";
import { api, type StoreConfig } from "./api";
import type { Item } from "./catalog";

export type Word = keyof typeof en;
type Dictionary = Record<Word, string>;
type Mobs = Record<string, [string, string]>;
export type Profile = { name: string; head: string };

export const LANGUAGES: [string, string][] = [
  ["en", "English"], ["hu", "Magyar"], ["de", "Deutsch"], ["es", "Español"], ["fr", "Français"], ["it", "Italiano"], ["pt", "Português"],
  ["nl", "Nederlands"], ["pl", "Polski"], ["ro", "Română"], ["cs", "Čeština"], ["sk", "Slovenčina"], ["tr", "Türkçe"], ["uk", "Українська"],
];
export const CURRENCIES = Object.keys(M.CURRENCIES);

const EURO = "AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK BG".split(" ");
const HOME: Record<string, string> = { HU: "HUF", GB: "GBP", PL: "PLN", CZ: "CZK", SE: "SEK", NO: "NOK", DK: "DKK", CH: "CHF", CA: "CAD", AU: "AUD" };

const words = import.meta.glob<{ default: Dictionary }>("../lang/*.json");
const mobs = import.meta.glob<{ default: Mobs }>("../lang/mobs/*.json");

function first() {
  const saved = localStorage.getItem("valesmp-language");
  if (saved && LANGUAGES.some(([l]) => l === saved)) return saved;
  return navigator.languages.map((l) => l.slice(0, 2).toLowerCase()).find((l) => LANGUAGES.some(([x]) => x === l)) || "en";
}

async function read(lang: string): Promise<[Dictionary, Mobs]> {
  if (lang === "en") return [en, {}];
  const [w, m] = await Promise.all([words[`../lang/${lang}.json`](), mobs[`../lang/mobs/${lang}.json`]()]);
  return [{ ...en, ...w.default }, m.default];
}

const begin = first();
export const languageReady = read(begin).catch((): [Dictionary, Mobs] => [en, {}]);

function person(): Profile | null {
  try {
    const p = JSON.parse(localStorage.getItem("valesmp-player") || "null");
    return p && typeof p.name === "string" && typeof p.head === "string" ? p : null;
  } catch {
    return null;
  }
}

type Shop = {
  t: (word: Word, values?: Record<string, string | number>) => string;
  mob: (item: Item) => { name: string; drops: string };
  lang: string;
  setLang: (l: string) => void;
  currency: string;
  setCurrency: (c: string) => void;
  ready: (c: string) => boolean;
  minor: (cents: number, quantity?: number) => number;
  show: (minor: number) => string;
  price: (cents: number, quantity?: number) => string;
  whole: (n: number) => string;
  reload: () => Promise<StoreConfig>;
  player: Profile | null;
  setPlayer: (p: Profile | null) => void;
  sheet: "" | "login" | "prefs";
  setSheet: (s: "" | "login" | "prefs") => void;
};

const Ctx = createContext<Shop | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState(begin);
  const [dict, setDict] = useState<[Dictionary, Mobs]>([en, {}]);
  const [chosen, setChosen] = useState(() => localStorage.getItem("valesmp-currency") || "");
  const [guess, setGuess] = useState("USD");
  const [rates, setRates] = useState<Record<string, number>>({});
  const [player, setPlayerState] = useState<Profile | null>(person);
  const [sheet, setSheet] = useState<Shop["sheet"]>("");

  const reload = useCallback(async () => {
    const c = await api<StoreConfig>("/api/config");
    setRates(c.rates || {});
    const land = c.country || "";
    setGuess(HOME[land] || (EURO.includes(land) ? "EUR" : "USD"));
    return c;
  }, []);

  useEffect(() => {
    reload().catch(() => undefined);
  }, [reload]);

  useEffect(() => {
    let alive = true;
    document.documentElement.lang = lang;
    (lang === begin ? languageReady : read(lang)).then((d) => alive && setDict(d)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [lang]);

  const want = chosen || guess;
  const currency = M.rateOf(want, rates) ? want : "USD";

  const value = useMemo<Shop>(() => {
    const digits = (M.CURRENCIES as Record<string, number>)[currency];
    const format = new Intl.NumberFormat(lang, { style: "currency", currency, currencyDisplay: "narrowSymbol", minimumFractionDigits: digits, maximumFractionDigits: digits });
    const number = new Intl.NumberFormat(lang, { maximumFractionDigits: 0 });
    const minor = (cents: number, quantity = 1) => (M.convert(cents, currency, rates) as number) * quantity;
    const show = (n: number) => format.format(n / 10 ** digits);
    return {
      t: (word, values = {}) => Object.entries(values).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), dict[0][word]),
      mob: (item) => ({ name: dict[1][item.mob!]?.[0] || item.short, drops: dict[1][item.mob!]?.[1] || item.drops! }),
      lang,
      setLang: (l) => {
        localStorage.setItem("valesmp-language", l);
        setLangState(l);
      },
      currency,
      setCurrency: (c) => {
        localStorage.setItem("valesmp-currency", c);
        setChosen(c);
      },
      ready: (c) => (M.rateOf(c, rates) as number) > 0,
      minor, show,
      price: (cents, quantity = 1) => show(minor(cents, quantity)),
      whole: (n) => number.format(n),
      reload,
      player,
      setPlayer: (p) => {
        if (p) localStorage.setItem("valesmp-player", JSON.stringify(p));
        else localStorage.removeItem("valesmp-player");
        setPlayerState(p);
      },
      sheet, setSheet,
    };
  }, [lang, dict, currency, rates, player, sheet, reload]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useShop() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useShop outside ShopProvider");
  return c;
}
