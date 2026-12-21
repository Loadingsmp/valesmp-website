import { useState } from "react";
import { Check, Copy } from "lucide-react";

export const SERVER_ADDRESS = "valesurvival.xyz";

export default function CopyIp({ compact = false }: { compact?: boolean }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SERVER_ADDRESS);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch {
      setDone(false);
    }
  };
  return (
    <button onClick={copy} className={`btn btn-ghost ${compact ? "!py-2 !text-sm" : ""}`} title="Copy the server address">
      {done ? <Check size={16} className="text-leaf-300" /> : <Copy size={16} />}
      <span className="font-pixel text-[12px] tracking-normal">{done ? "Copied" : SERVER_ADDRESS}</span>
    </button>
  );
}
