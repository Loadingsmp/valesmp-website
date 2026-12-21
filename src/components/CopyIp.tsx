import { useState } from "react";

export const SERVER_ADDRESS = "valesurvival.xyz";

export default function CopyIp({ className = "" }: { className?: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SERVER_ADDRESS);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      setDone(false);
    }
  };
  return (
    <button onClick={copy} className={`mc-btn ${className}`} title="Copy the server address">
      {done ? "Copied!" : SERVER_ADDRESS}
    </button>
  );
}
