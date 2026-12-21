import { useState } from "react";
import { ChevronDown } from "lucide-react";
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
    <section className="container max-w-3xl py-20">
      <SectionHead id="help" eyebrow="Help" title="Questions and answers" />
      <div className="space-y-3">
        {QA.map(([q, a], i) => (
          <div key={q} className="card overflow-hidden">
            <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-[17px] font-semibold" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
              {q}
              <ChevronDown size={18} className={`shrink-0 text-leaf-300 transition-transform ${open === i ? "rotate-180" : ""}`} />
            </button>
            <div className={`grid transition-all duration-300 ${open === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <p className="overflow-hidden px-5 text-frost-400">
                <span className="block pb-5">{a}</span>
              </p>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-8 text-center text-frost-400">
        Still stuck? <a href={DISCORD} target="_blank" rel="noreferrer" className="font-semibold text-leaf-300 hover:underline">Ask us on Discord</a>
      </p>
    </section>
  );
}
