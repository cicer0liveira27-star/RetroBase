import { useEffect, useId, useRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export function Abas<T extends string>({ ops, valor, trocar, rotulo, className }: { ops: { id: T; nome: ReactNode }[]; valor: T; trocar: (v: T) => void; rotulo: string; className?: string }) {
  const id = useId();
  const cx = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = cx.current, b = c?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (c && b) c.scrollTo({ left: b.offsetLeft - (c.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  }, [valor]);
  return (
    <div ref={cx} role="group" aria-label={rotulo} className={cn("semrolagem relative inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full bg-[var(--panel)] p-[5px] shadow-[var(--sombra)]", className)}>
      {ops.map((o) => {
        const on = o.id === valor;
        return (
          <button key={o.id} type="button" aria-pressed={on} onClick={() => trocar(o.id)}
            className={cn("relative h-11 flex-none whitespace-nowrap rounded-full px-[18px] text-[14.5px] font-semibold transition-colors focus-visible:outline-offset-[-2px]", on ? "text-[var(--bg)]" : "text-[var(--mute)] hover:text-[var(--fg)]")}>
            {on && <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-[var(--fg)]" transition={{ type: "spring", bounce: 0.12, duration: 0.5 }} />}
            <span className="relative">{o.nome}</span>
          </button>
        );
      })}
    </div>
  );
}

/** O conteúdo entra pelo lado da aba escolhida. */
export function Desliza({ chave, sentido, children }: { chave: string; sentido: number; children: ReactNode }) {
  return <motion.div key={chave} initial={{ x: sentido * 70, opacity: sentido ? 0 : 1 }} animate={{ x: 0, opacity: 1 }} transition={{ type: "spring", bounce: 0, duration: 0.5 }}>{children}</motion.div>;
}
