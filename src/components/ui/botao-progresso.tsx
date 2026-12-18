import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { Check } from "lucide-react";
import { cn, esperar } from "@/lib/utils";

/** Controla o botão que vira barra. A barra só completa quando a ação termina de verdade. */
export function useProgresso() {
  const [fase, setFase] = useState<"parado" | "indo" | "feito">("parado");
  const [erro, setErro] = useState("");
  const v = useMotionValue(0);
  const ocupado = useRef(false);
  async function rodar(acao: () => Promise<unknown>, depois?: () => void) {
    if (ocupado.current) return;
    ocupado.current = true;
    setErro(""); setFase("indo"); v.set(0.04);
    const sobe = animate(v, 0.9, { duration: 4, ease: [0.1, 0.7, 0.2, 1] });
    try {
      await Promise.all([acao(), esperar(450)]);
      sobe.stop();
      await animate(v, 1, { duration: 0.22 });
      setFase("feito");
      await esperar(480);
      depois?.();
      setFase("parado");
    } catch (e) {
      sobe.stop();
      setFase("parado");
      setErro(e instanceof Error ? e.message : "Não deu para concluir. Tente de novo.");
    } finally { ocupado.current = false; }
  }
  return { fase, erro, setErro, v, rodar };
}
export type Progresso = ReturnType<typeof useProgresso>;

export function BotaoProgresso({ p, children, className, type = "submit", onClick, cor = "bg-[var(--ouro)] text-[#171206] hover:bg-[#f8c158]" }: { cor?: string; p: Progresso; children: ReactNode; className?: string; type?: "submit" | "button"; onClick?: () => void }) {
  const w = useTransform(p.v, (x) => `${x * 100}%`);
  const indo = p.fase === "indo";
  return (
    <span className={cn("relative grid min-h-[50px] place-items-center", className)}>
      <motion.button type={type} onClick={onClick} disabled={p.fase !== "parado"} aria-busy={indo} initial={false}
        animate={{ height: indo ? 12 : 50 }} transition={{ type: "spring", bounce: 0, duration: 0.38 }}
        className={cn("relative w-full overflow-hidden rounded-full px-6 font-[650] transition-colors", indo ? "bg-[var(--line2)]" : p.fase === "feito" ? "bg-[var(--verde)] text-white" : cor)}>
        {indo && <motion.span role="progressbar" aria-label="Salvando" className="absolute inset-y-0 left-0 rounded-full bg-[var(--ouro)]" style={{ width: w }} />}
        <AnimatePresence mode="popLayout" initial={false}>
          {!indo && <motion.span key={p.fase} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="relative inline-flex items-center justify-center gap-2 whitespace-nowrap">
            {p.fase === "feito" ? <><Check className="h-5 w-5" strokeWidth={2.6} />Pronto</> : children}
          </motion.span>}
        </AnimatePresence>
      </motion.button>
    </span>
  );
}
