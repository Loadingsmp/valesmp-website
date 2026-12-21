import { useState } from "react";
import SectionHead from "./SectionHead";

export const DISCORD = "https://discord.gg/valesmp";

const QA = [
  ["When do I get my items?", "Within a few seconds when you are on spawn or in the survival world. If you are offline or in the lobby, the order waits and arrives as soon as you join spawn or the survival world."],
  ["I play on Bedrock. What name do I enter?", "Your name as the server shows it, with the dot in front, for example .Steve. Java players enter their name without a dot."],
  ["My inventory is full.", "Spawners wait until you have enough free slots. The server tells you how many to free, then delivers right away. Ranks and keys never need space."],
  ["Do ranks expire?", "No. Ranks from the store are permanent and keep everything the ranks below them give."],
  ["How can I pay?", "With PayPal, or with a debit or credit card through PayPal's checkout where PayPal offers it. Prices are in US dollars."],
  ["Something went wrong with my order.", "Open a ticket on our Discord with your Minecraft name and the PayPal order number from your receipt."],
];

export default function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className="container max-w-3xl py-16">
      <SectionHead id="help" title="Questions and" accent="answers" />
      <div className="space-y-4">
        {QA.map(([q, a], i) => (
          <div key={q} className="panel-plain bg-transparent">
            <button className="sh flex w-full items-center justify-between gap-4 text-left text-[24px] text-ink-100 hover:text-au-light" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
              {q}
              <span className="text-au-light">{open === i ? "-" : "+"}</span>
            </button>
            {open === i && <p className="sh mt-3 text-[16px] leading-snug text-ink-300">{a}</p>}
          </div>
        ))}
      </div>
      <p className="sh mt-8 text-center text-[16px] text-ink-300">
        Still stuck? <a href={DISCORD} target="_blank" rel="noreferrer" className="text-au-light hover:underline">Ask us on Discord</a>
      </p>
    </section>
  );
}
