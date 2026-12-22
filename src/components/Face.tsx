import { useEffect, useState } from "react";

export default function Face({ head, size, className = "" }: { head: string; size?: number; className?: string }) {
  const [tries, setTries] = useState(0);
  useEffect(() => setTries(0), [head]);
  return (
    <img
      src={`https://mc-heads.net/avatar/${head}/8${tries ? `?again=${tries}` : ""}`}
      alt=""
      width={size}
      height={size}
      style={size ? { width: size, height: size } : undefined}
      onError={() => tries < 4 && setTimeout(() => setTries((n) => n + 1), 700 * (tries + 1))}
      className={`pixel shrink-0 ${className}`}
    />
  );
}
