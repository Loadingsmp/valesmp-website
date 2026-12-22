import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
import { useShop, type Profile } from "@/lib/shop";
import Object3D from "./Object3D";
import { PixelText } from "./RankWord";
import Sheet from "./Sheet";

type Found = { found: boolean | null; name: string; head: string | null };
const STEVE = "MHF_Steve";

export default function Login() {
  const { t, player, setPlayer, setSheet } = useShop();
  const [bedrock, setBedrock] = useState(player?.name.startsWith(".") || false);
  const [text, setText] = useState(player?.name.replace(/^\./, "") || "");
  const [hit, setHit] = useState<Found | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const plain = text.trim().replace(/\s+/g, "_");
  const full = bedrock ? `.${plain}`.slice(0, 16) : plain;
  const valid = /^\.?[A-Za-z0-9_]{2,16}$/.test(full);

  useEffect(() => {
    if (innerWidth >= 768) input.current?.focus();
  }, []);

  useEffect(() => {
    setHit(null);
    if (!valid) return setBusy(false);
    let alive = true;
    setBusy(true);
    const wait = setTimeout(() => {
      api<Found>(`/api/player?name=${encodeURIComponent(full)}`)
        .then((f) => alive && setHit(f))
        .catch(() => alive && setHit({ found: null, name: full, head: bedrock ? null : full }))
        .finally(() => alive && setBusy(false));
    }, 450);
    return () => {
      alive = false;
      clearTimeout(wait);
    };
  }, [full, valid, bedrock]);

  const head = hit?.head || STEVE;
  const shown = hit?.found ? hit.name : valid ? full : "";
  const bad = text.length > 0 && !valid;
  const missing = hit?.found === false;
  const close = () => setSheet("");
  const enter = () => {
    if (!valid || missing || busy) return;
    const p: Profile = { name: hit?.found ? hit.name : full, head };
    setPlayer(p);
    close();
  };

  return (
    <Sheet title={t("who")} onClose={close}>
      <div className="grid md:grid-cols-[300px_1fr]">
        <div className="relative h-[240px] overflow-hidden bg-[#1f6fff] md:h-auto md:min-h-[520px]">
          <Object3D kind="player" zoom={1.45} state={`${head}|${shown}`} follow className="absolute inset-0 top-8 h-[calc(100%-32px)] w-full" />
          <div className="absolute inset-x-0 top-5 flex justify-center md:top-12">
            {shown && <PixelText text={shown} scale={2} />}
          </div>
        </div>
        <form className="flex flex-col p-6 md:p-10" onSubmit={(e) => { e.preventDefault(); enter(); }}>
          <h2 className="pr-12 text-[36px] font-extrabold leading-[1.02] tracking-[-0.045em] md:text-[44px]">{t("who")}</h2>
          <p className="mt-3 text-[16px] leading-snug text-soft">{t("whoText")}</p>
          <div className="mt-7 flex rounded-full bg-lift p-1" role="tablist">
            {(["Java", "Bedrock"] as const).map((e) => {
              const on = (e === "Bedrock") === bedrock;
              return (
                <button key={e} type="button" role="tab" aria-selected={on} onClick={() => { setBedrock(e === "Bedrock"); input.current?.focus(); }} className="relative h-11 flex-1 rounded-full text-[16px] font-semibold">
                  {on && <motion.span layoutId="edition" className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                  <span className={`relative ${on ? "text-black" : "text-soft"}`}>{e}</span>
                </button>
              );
            })}
          </div>
          <label htmlFor="player-name" className="mb-2 mt-6 block text-[15px] font-medium text-soft">{t(bedrock ? "tag" : "name")}</label>
          <div className={`flex h-16 items-center rounded-[20px] bg-lift px-5 ring-2 transition ${bad || missing ? "ring-[#ff5a5f]" : "ring-transparent focus-within:ring-white"}`}>
            <input
              ref={input}
              id="player-name"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={bedrock ? "Steve 123" : "Steve"}
              maxLength={16}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="h-full w-full min-w-0 bg-transparent text-[20px] font-semibold !outline-none placeholder:text-[#5e5e68]"
            />
          </div>
          <p className={`mt-2 min-h-[21px] text-[14px] ${bad || missing ? "text-[#ff8a8d]" : "text-soft"}`}>{bad ? t("bad") : missing ? t("missing") : busy ? t("checking") : bedrock && valid ? full : ""}</p>
          <div className="mt-auto flex gap-3 pt-6">
            {player && <button type="button" className="pill pill-dark h-14" onClick={() => { setPlayer(null); close(); }}>{t("logout")}</button>}
            <button className="pill pill-white h-14 flex-1 disabled:opacity-40" disabled={!valid || missing || busy}>{t("continue")}</button>
          </div>
        </form>
      </div>
    </Sheet>
  );
}
