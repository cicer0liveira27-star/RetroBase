import { useRef, useState } from "react";
import { motion } from "motion/react";
import { Search, X } from "lucide-react";

export function BuscaLupa({ valor, trocar, rotulo, largura = 260 }: { valor: string; trocar: (v: string) => void; rotulo: string; largura?: number }) {
  const [ab, setAb] = useState(false);
  const inp = useRef<HTMLInputElement>(null), bt = useRef<HTMLButtonElement>(null);
  const aberta = ab || !!valor;
  const fecha = () => { trocar(""); setAb(false); bt.current?.focus(); };
  return (
    <motion.div role="search" initial={false} animate={{ width: aberta ? largura : 54 }} transition={{ type: "spring", bounce: 0.1, duration: 0.5 }}
      className="relative h-[54px] min-w-[54px] max-w-full shrink overflow-hidden rounded-full bg-[var(--panel)] shadow-[var(--sombra)] focus-within:ring-2 focus-within:ring-[var(--marca)]">
      <button ref={bt} type="button" aria-label={rotulo} aria-expanded={aberta} onClick={() => { setAb(true); inp.current?.focus(); }} className="absolute left-0 top-0 z-[1] grid h-[54px] w-[54px] place-items-center outline-none"><Search className="h-5 w-5" strokeWidth={1.9} /></button>
      <input ref={inp} value={valor} tabIndex={aberta ? 0 : -1} aria-label={rotulo} placeholder={rotulo} autoComplete="off" onChange={(e) => trocar(e.target.value)}
        onBlur={() => !valor && setAb(false)} onKeyDown={(e) => e.key === "Escape" && fecha()}
        className={"h-full w-full bg-transparent pl-[52px] pr-12 text-base outline-none transition-opacity " + (aberta ? "" : "pointer-events-none opacity-0")} />
      {valor && <button type="button" aria-label="Limpar busca" onClick={fecha} className="absolute right-1 top-[5px] grid h-11 w-11 place-items-center rounded-full text-[var(--mute)]"><X className="h-[18px] w-[18px]" /></button>}
    </motion.div>
  );
}
