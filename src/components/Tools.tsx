import { Globe } from "lucide-react";
import { useShop } from "@/lib/shop";
import Face from "./Face";

export default function Tools({ clear = false }: { clear?: boolean }) {
  const { t, lang, currency, player, setSheet } = useShop();
  const look = clear ? "bg-black/20 text-white hover:bg-black/35" : "pill-dark";
  return (
    <>
      <button className={`pill px-3.5 sm:px-5 ${look}`} onClick={() => setSheet("prefs")} aria-label={t("prefs")}>
        <Globe size={18} strokeWidth={2.3} />
        <span className="hidden sm:inline">{lang.toUpperCase()}, {currency}</span>
      </button>
      <button className={`pill max-w-[190px] ${player ? "px-3 sm:pr-5" : "px-4 sm:px-5"} ${look}`} onClick={() => setSheet("login")}>
        {player ? (
          <>
            <Face head={player.head} size={26} className="rounded-[6px]" />
            <span className="hidden truncate sm:inline">{player.name}</span>
          </>
        ) : t("login")}
      </button>
    </>
  );
}
