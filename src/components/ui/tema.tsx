import { useEffect, useId, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

const OPS = [{ id: "claro", nome: "Modo diurno", I: Sun }, { id: "escuro", nome: "Modo noturno", I: Moon }, { id: "auto", nome: "Modo automático", I: Monitor }] as const;
const ler = () => { try { return localStorage.getItem("garra.tema") || "auto"; } catch { return "auto"; } };

export function Tema({ className }: { className?: string }) {
  const [t, setT] = useState(ler);
  const id = useId();
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme:dark)");
    const aplica = () => { document.documentElement.dataset.tema = t === "auto" ? (mq.matches ? "escuro" : "claro") : t; };
    aplica();
    try { localStorage.setItem("garra.tema", t); } catch { /* sem memória no navegador */ }
    mq.addEventListener("change", aplica);
    return () => mq.removeEventListener("change", aplica);
  }, [t]);
  return (
    <div role="group" aria-label="Aparência" className={cn("flex h-11 flex-none items-center rounded-full bg-[var(--panel)] p-1 shadow-[var(--sombra)]", className)}>
      {OPS.map(({ id: k, nome, I }) => (
        <button key={k} type="button" aria-pressed={t === k} aria-label={nome} title={nome} onClick={() => setT(k)}
          className={cn("relative grid h-9 w-9 place-items-center rounded-full", t === k ? "text-[var(--bg)]" : "text-[var(--mute)] hover:text-[var(--fg)]")}>
          {t === k && <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-[var(--fg)]" transition={{ type: "spring", bounce: 0, duration: 0.4 }} />}
          <I className="relative h-[18px] w-[18px]" strokeWidth={1.9} />
        </button>
      ))}
    </div>
  );
}
