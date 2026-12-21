import SectionHead from "./SectionHead";

const STEPS = [
  ["1", "Fill your cart", "Ranks, spawners or keys. Prices are in US dollars."],
  ["2", "Your name", "Exactly as in game. Bedrock names start with a dot."],
  ["3", "Pay", "With PayPal or a card through PayPal."],
  ["4", "Play", "A title, fireworks and a chat line tell you it arrived."],
];

export default function Steps() {
  return (
    <section className="container py-16">
      <SectionHead id="how" title="How it" accent="works" />
      <ol className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([n, title, text]) => (
          <li key={n} className="panel">
            <span className="sh text-[48px] leading-none text-au-light">{n}</span>
            <h3 className="sh mt-3 text-[24px] text-ink-100">{title}</h3>
            <p className="sh mt-1 text-[16px] leading-snug text-ink-300">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
