type Checkout = {
  init: (o: Record<string, unknown>) => void;
  launch: () => Promise<void> | void;
  close?: () => void;
  on: (event: string, run: (e?: unknown) => void) => void;
};

declare global {
  interface Window {
    Tebex?: { checkout: Checkout };
  }
}

const LOCALE: Record<string, string> = { en: "en_US", hu: "hu_HU", de: "de_DE", es: "es_ES", fr: "fr_FR", it: "it_IT", pt: "pt_PT", nl: "nl_NL", pl: "pl_PL", ro: "ro_RO", cs: "cs_CZ", sk: "sk_SK", tr: "tr_TR", uk: "uk_UA" };
let loading: Promise<Checkout> | null = null;
const now: { paid: () => void; closed: () => void } = { paid: () => undefined, closed: () => undefined };

export function loadTebex(): Promise<Checkout> {
  loading ??= new Promise<Checkout>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://js.tebex.io/v/1.js";
    s.async = true;
    s.onload = () => {
      const c = window.Tebex?.checkout;
      if (!c) return reject(new Error("Tebex did not load."));
      c.on("payment:complete", () => now.paid());
      c.on("close", () => now.closed());
      resolve(c);
    };
    s.onerror = () => reject(new Error("Tebex could not be reached."));
    document.head.appendChild(s);
  }).catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}

export const small = () => matchMedia("(max-width: 820px), (pointer: coarse)").matches;

export async function openTebex(ident: string, lang: string, on: { paid: () => void; closed: () => void }) {
  const c = await loadTebex();
  Object.assign(now, on);
  c.init({ ident, locale: LOCALE[lang] || LOCALE.en, theme: "dark", closeOnPaymentComplete: true, colors: [{ name: "primary", color: "#35d32f" }] });
  await c.launch();
}
