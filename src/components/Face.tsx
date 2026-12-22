import { useEffect, useRef } from "react";
import { STEVE, skinUrl } from "@/lib/skin";

export default function Face({ head, size, className = "" }: { head: string | null; size?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    let wait: ReturnType<typeof setTimeout>;
    const load = (again: number) => {
      const img = new Image();
      img.onload = () => {
        const c = alive && ref.current?.getContext("2d");
        if (!c) return;
        c.clearRect(0, 0, 8, 8);
        c.drawImage(img, 8, 8, 8, 8, 0, 0, 8, 8);
        c.drawImage(img, 40, 8, 8, 8, 0, 0, 8, 8);
      };
      img.onerror = () => {
        if (alive && again < 4) wait = setTimeout(() => load(again + 1), 700 * (again + 1));
      };
      img.src = skinUrl(head || STEVE, again);
    };
    load(0);
    return () => {
      alive = false;
      clearTimeout(wait);
    };
  }, [head]);
  return <canvas ref={ref} width={8} height={8} aria-hidden style={size ? { width: size, height: size } : undefined} className={`pixel shrink-0 ${className}`} />;
}
