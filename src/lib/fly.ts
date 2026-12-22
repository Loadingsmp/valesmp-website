import { calm } from "./calm";

export function flyToCart(from: HTMLElement | null) {
  const goal = [...document.querySelectorAll<HTMLElement>("[data-cart]")].find((e) => e.getBoundingClientRect().width > 0);
  const art = from?.querySelector("canvas");
  if (!goal || !art || calm()) return;
  const a = art.getBoundingClientRect();
  const b = goal.getBoundingClientRect();
  const copy = document.createElement("canvas");
  copy.width = Math.round(a.width);
  copy.height = Math.round(a.height);
  copy.getContext("2d")!.drawImage(art, 0, 0, copy.width, copy.height);
  Object.assign(copy.style, { position: "fixed", left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, zIndex: "80", pointerEvents: "none" });
  document.body.appendChild(copy);
  const dx = b.left + b.width / 2 - a.left - a.width / 2;
  const dy = b.top + b.height / 2 - a.top - a.height / 2;
  copy.animate(
    [
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 70}px) scale(0.7) rotate(-14deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.08) rotate(20deg)`, opacity: 0.9 },
    ],
    { duration: 720, easing: "cubic-bezier(0.5,0,0.3,1)" },
  ).onfinish = () => copy.remove();
}
