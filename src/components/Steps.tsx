import SectionHead from "./SectionHead";

const STEPS = [
  ["1", "Fill your cart", "Pick a rank, spawners or keys. Prices are in US dollars."],
  ["2", "Enter your name", "Your Minecraft name, exactly as in game. Bedrock names start with a dot."],
  ["3", "Pay with PayPal", "Use your PayPal account or a card, the order goes to the server at once."],
  ["4", "Play", "A title, fireworks and a chat message tell you it arrived. Offline? It waits for your next join."],
];

export default function Steps() {
  return (
    <section className="container py-20">
      <SectionHead id="how" eyebrow="How it works" title="From checkout to your inventory" />
      <ol className="grid gap-4 md:grid-cols-4">
        {STEPS.map(([n, title, text]) => (
          <li key={n} className="card p-6">
            <span className="grid h-11 w-11 place-items-center rounded-lg bg-gold-500/15 font-pixel text-xl font-bold text-gold-300 ring-1 ring-gold-300/25">{n}</span>
            <h3 className="mt-4 text-lg font-bold">{title}</h3>
            <p className="mt-1.5 text-sm text-frost-400">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
