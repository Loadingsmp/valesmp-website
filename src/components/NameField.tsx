import { USERNAME } from "@/lib/catalog";
import { useCart } from "@/lib/cart";

export function avatar(name: string) {
  const java = /^[A-Za-z0-9_]{3,16}$/.test(name);
  return `https://mc-heads.net/avatar/${java ? name : "MHF_Steve"}/8`;
}

export default function NameField({ id, onEdit, className = "" }: { id: string; onEdit?: () => void; className?: string }) {
  const { name, setName } = useCart();
  const clean = name.trim();
  const bad = clean.length > 0 && !USERNAME.test(clean);
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-[15px] font-medium text-soft">Your Minecraft name</label>
      <div className={`flex h-16 items-center gap-3 rounded-[20px] bg-lift pl-3 pr-5 ring-2 transition ${bad ? "ring-[#ff5a5f]" : "ring-transparent focus-within:ring-white"}`}>
        <img src={avatar(clean)} alt="" width={40} height={40} className="pixel h-10 w-10 rounded-[8px]" />
        <input
          id={id}
          value={name}
          onChange={(e) => {
            setName(e.target.value.replace(/\s/g, ""));
            onEdit?.();
          }}
          placeholder="Steve"
          maxLength={17}
          autoComplete="off"
          spellCheck={false}
          className="h-full w-full min-w-0 bg-transparent text-[20px] font-semibold !outline-none placeholder:text-[#5e5e68]"
        />
      </div>
      <p className={`mt-2 text-[14px] ${bad ? "text-[#ff8a8d]" : "text-soft"}`}>{bad ? "2 to 16 letters, numbers or _" : "On Bedrock, put a dot in front: .Steve"}</p>
    </div>
  );
}
